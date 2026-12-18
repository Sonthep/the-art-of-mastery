"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDiscipline, getExercise, getLesson } from "@/lib/content/registry";
import { TRAINING_TYPE_KEYS } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, optionalInt, optionalText, parseForm, text } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { requireUser } from "@/lib/server/session";
import { localDate } from "@/lib/utils/dates";
import { newId } from "@/lib/utils/id";

const optionalId = z
  .string()
  .max(200)
  .optional()
  .transform((v) => (v ? v : null));

const startSchema = z.object({
  trainingType: z.enum(TRAINING_TYPE_KEYS),
  title: text(200),
  disciplineId: optionalId,
  lessonId: optionalId,
  exerciseId: optionalId,
  planItemId: optionalId,
});

export async function startSession(form: FormData) {
  const { user, today } = await getContext();
  const v = parseForm(startSchema, form);
  if (v.disciplineId && !getDiscipline(v.disciplineId)) throw new Error("Unknown discipline");
  if (v.lessonId && !getLesson(v.lessonId)) throw new Error("Unknown lesson");
  if (v.exerciseId && !getExercise(v.exerciseId)) throw new Error("Unknown exercise");
  if (v.planItemId) {
    const item = await getDb().query.trainingPlanItems.findFirst({
      where: and(eq(schema.trainingPlanItems.id, v.planItemId), eq(schema.trainingPlanItems.userId, user.id)),
    });
    if (!item) throw new Error("Unknown plan item");
  }
  const disciplineId = v.disciplineId ?? (v.lessonId ? getLesson(v.lessonId)!.disciplineId : null);
  const id = newId();
  await getDb().insert(schema.trainingSessions).values({
    id,
    userId: user.id,
    trainingType: v.trainingType,
    title: v.title,
    disciplineId,
    lessonId: v.lessonId,
    exerciseId: v.exerciseId,
    planItemId: v.planItemId,
    status: "active",
    startedAt: nowIso(),
    localDate: today,
  });
  redirect(`/training/session/${id}`);
}

const completeSchema = z.object({
  id: z.string().max(64),
  minutes: z.coerce.number().int().min(0).max(24 * 60),
  observations: optionalText(20_000),
  selfRating: optionalInt(1, 5),
});

export async function completeSession(form: FormData) {
  const { user, settings } = await getContext();
  const v = parseForm(completeSchema, form);
  const db = getDb();
  const session = await db.query.trainingSessions.findFirst({
    where: and(eq(schema.trainingSessions.id, v.id), eq(schema.trainingSessions.userId, user.id)),
  });
  if (!session) throw new Error("Session not found");
  const now = nowIso();
  await db
    .update(schema.trainingSessions)
    .set({
      status: "completed",
      endedAt: now,
      durationSeconds: v.minutes * 60,
      observations: v.observations,
      selfRating: v.selfRating,
      // Attribute the session to the day it started, in the user's timezone.
      localDate: localDate(settings.timezone, new Date(session.startedAt)),
    })
    .where(eq(schema.trainingSessions.id, session.id));
  if (session.planItemId) {
    await db
      .update(schema.trainingPlanItems)
      .set({ completed: true, completedAt: now, actualMinutes: v.minutes })
      .where(and(eq(schema.trainingPlanItems.id, session.planItemId), eq(schema.trainingPlanItems.userId, user.id)));
  }
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/training");
  revalidatePath("/planner");
  redirect("/training");
}

export async function abandonSession(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb()
    .update(schema.trainingSessions)
    .set({ status: "abandoned", endedAt: nowIso() })
    .where(and(eq(schema.trainingSessions.id, id), eq(schema.trainingSessions.userId, user.id)));
  revalidatePath("/training");
  redirect("/training");
}

export async function deleteSession(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb()
    .delete(schema.trainingSessions)
    .where(and(eq(schema.trainingSessions.id, id), eq(schema.trainingSessions.userId, user.id)));
  revalidatePath("/training");
  revalidatePath("/");
  revalidatePath("/dashboard");
}

const submissionSchema = z.object({
  submissionId: optionalId,
  exerciseId: z.string().max(200),
  intent: z.enum(["draft", "submit"]),
  answer: z.string().max(100_000).default(""),
  observations: optionalText(20_000),
  realWorldApplication: optionalText(20_000),
  evidence: optionalText(20_000),
  selfScore: optionalInt(1, 5),
  selfEvaluation: optionalText(20_000),
  revisionNote: optionalText(1000),
});

/**
 * Saves a draft, or submits a revision. Every submit snapshots the answer as a
 * numbered revision so the history of improvement is preserved.
 */
export async function saveSubmission(form: FormData) {
  const user = await requireUser();
  const v = parseForm(submissionSchema, form);
  const found = getExercise(v.exerciseId);
  if (!found) throw new Error("Unknown exercise");
  const db = getDb();
  const now = nowIso();
  let id = v.submissionId;
  let revisionCount = 0;

  if (id) {
    const existing = await db.query.exerciseSubmissions.findFirst({
      where: and(eq(schema.exerciseSubmissions.id, id), eq(schema.exerciseSubmissions.userId, user.id)),
    });
    if (!existing) throw new Error("Submission not found");
    revisionCount = existing.revisionCount;
  } else {
    id = newId();
    await db.insert(schema.exerciseSubmissions).values({
      id,
      userId: user.id,
      exerciseId: found.exercise.id,
      lessonId: found.lesson.id,
      disciplineId: found.lesson.disciplineId,
      answer: "",
    });
  }

  const fields = {
    answer: v.answer,
    observations: v.observations,
    realWorldApplication: v.realWorldApplication,
    evidence: v.evidence,
    selfScore: v.selfScore,
    selfEvaluation: v.selfEvaluation,
    updatedAt: now,
  };

  if (v.intent === "submit") {
    if (!v.answer.trim()) throw new Error("Answer is required to submit");
    const nextRevision = revisionCount + 1;
    await db.batch([
      db
        .update(schema.exerciseSubmissions)
        .set({ ...fields, status: "submitted", revisionCount: nextRevision, submittedAt: now })
        .where(eq(schema.exerciseSubmissions.id, id)),
      db.insert(schema.exerciseRevisions).values({
        id: newId(),
        submissionId: id,
        userId: user.id,
        revisionNumber: nextRevision,
        answer: v.answer,
        note: v.revisionNote,
      }),
    ]);
  } else {
    await db.update(schema.exerciseSubmissions).set(fields).where(eq(schema.exerciseSubmissions.id, id));
  }
  revalidatePath(`/training/exercise/${found.exercise.id}`);
  revalidatePath("/training");
  redirect(`/training/exercise/${encodeURIComponent(found.exercise.id)}?attempt=${id}&saved=${v.intent}`);
}

export async function newAttempt(form: FormData) {
  const user = await requireUser();
  const exerciseId = z.string().max(200).parse(form.get("exerciseId"));
  const found = getExercise(exerciseId);
  if (!found) throw new Error("Unknown exercise");
  const id = newId();
  await getDb().insert(schema.exerciseSubmissions).values({
    id,
    userId: user.id,
    exerciseId: found.exercise.id,
    lessonId: found.lesson.id,
    disciplineId: found.lesson.disciplineId,
    answer: "",
  });
  redirect(`/training/exercise/${encodeURIComponent(found.exercise.id)}?attempt=${id}`);
}

export async function deleteSubmission(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  const row = await getDb().query.exerciseSubmissions.findFirst({
    where: and(eq(schema.exerciseSubmissions.id, id), eq(schema.exerciseSubmissions.userId, user.id)),
  });
  if (!row) return;
  await getDb().delete(schema.exerciseSubmissions).where(eq(schema.exerciseSubmissions.id, id));
  revalidatePath("/training");
  redirect(`/training/exercise/${encodeURIComponent(row.exerciseId)}`);
}
