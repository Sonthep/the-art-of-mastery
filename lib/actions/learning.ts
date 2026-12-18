"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDiscipline, getLesson } from "@/lib/content/registry";
import { decideEvidence, scoreObjective } from "@/lib/learning/assessment";
import { availablePaths, learning } from "@/lib/learning/runtime";
import { INTEGRATION_KIND, decideIntegrationEvidence } from "@/lib/learning/integration";
import { getAssessment, getIntegrationExercise, type ArtifactType } from "@/lib/server/learning";
import { getDb, schema } from "@/lib/server/db";
import { formToObject, optionalText, parseForm } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

function revalidateLearning(lessonId?: string) {
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/paths");
  revalidatePath("/paths/roadmap");
  if (lessonId) revalidatePath(`/lessons/${lessonId}`);
}

const goalSchema = z.object({
  goalType: z.enum(["lesson", "discipline", "interest"]),
  targetId: z.string().min(1).max(300),
  note: optionalText(500),
});

export async function addGoal(form: FormData) {
  const user = await requireUser();
  const v = parseForm(goalSchema, form);
  if (v.goalType === "lesson" ? !getLesson(v.targetId) : !getDiscipline(v.targetId)) throw new Error("Unknown goal target");
  await getDb()
    .insert(schema.learningGoals)
    .values({ id: newId(), userId: user.id, goalType: v.goalType, targetId: v.targetId, note: v.note })
    .onConflictDoNothing();
  revalidateLearning(v.goalType === "lesson" ? v.targetId : undefined);
}

export async function removeGoal(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.learningGoals).where(and(eq(schema.learningGoals.id, id), eq(schema.learningGoals.userId, user.id)));
  revalidateLearning();
}

/** Chooses the active path (guidance only — it never locks lessons). Empty value clears it. */
export async function setActivePath(form: FormData) {
  const user = await requireUser();
  const key = z.string().max(300).parse(form.get("pathKey") ?? "");
  if (key && !availablePaths().some((p) => p.key === key)) throw new Error("Unknown path");
  const db = getDb();
  const t = schema.learningGoals;
  await db.delete(t).where(and(eq(t.userId, user.id), eq(t.goalType, "path")));
  if (key) await db.insert(t).values({ id: newId(), userId: user.id, goalType: "path", targetId: key });
  revalidateLearning();
}

/**
 * Learner-declared prior experience: marks a lesson's foundations as satisfied without
 * re-studying. Self-reported by definition; shown as such and reversible.
 */
export async function declarePriorExperience(form: FormData) {
  const user = await requireUser();
  const v = parseForm(z.object({ lessonId: z.string().max(300), note: optionalText(1000) }), form);
  if (!getLesson(v.lessonId)) throw new Error("Unknown lesson");
  await getDb()
    .insert(schema.readinessOverrides)
    .values({ id: newId(), userId: user.id, lessonId: v.lessonId, kind: "prior_experience", note: v.note })
    .onConflictDoNothing();
  revalidateLearning(v.lessonId);
}

export async function clearReadinessOverride(form: FormData) {
  const user = await requireUser();
  const lessonId = z.string().max(300).parse(form.get("lessonId"));
  const t = schema.readinessOverrides;
  await getDb().delete(t).where(and(eq(t.userId, user.id), eq(t.lessonId, lessonId)));
  revalidateLearning(lessonId);
}

const LINK_TABLES = {
  submission: schema.exerciseSubmissions,
  portfolio: schema.portfolioItems,
  journal: schema.journalEntries,
  session: schema.trainingSessions,
} as const;

async function ownsArtifact(userId: string, type: keyof typeof LINK_TABLES, id: string): Promise<boolean> {
  const t = LINK_TABLES[type];
  const rows = await getDb().select({ id: t.id }).from(t).where(and(eq(t.id, id), eq(t.userId, userId))).limit(1);
  return rows.length > 0;
}

const attemptSchema = z.object({
  assessmentKey: z.string().max(300),
  selfLevel: z
    .union([z.literal(""), z.coerce.number().int().min(0).max(6)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  linkedType: z.enum(["", "submission", "portfolio", "journal", "session"]).optional(),
  linkedId: z.string().max(64).optional(),
});

/**
 * Records an assessment attempt as evidence. Objective items are auto-checked against
 * the curriculum answer key; open-ended items are stored, never graded by the system.
 */
export async function submitAssessment(form: FormData) {
  const user = await requireUser();
  const v = parseForm(attemptSchema, form);
  const assessment = await getAssessment(v.assessmentKey);
  if (!assessment) throw new Error("Unknown assessment");
  const lesson = getLesson(assessment.lessonId);
  if (!lesson) throw new Error("Unknown lesson");

  const raw = formToObject(form);
  const responses: Record<string, string> = {};
  for (const it of assessment.items) {
    const value = raw[`item:${it.itemKey}`];
    if (typeof value === "string") responses[it.itemKey] = value.slice(0, 20_000);
  }
  const confirmed = assessment.readinessCriteria
    .map((c) => c.criterionKey)
    .filter((k) => raw[`criterion:${k}`] === "on");

  let linked = false;
  const linkedType = v.linkedType || null;
  const linkedId = v.linkedId?.trim() || null;
  if (linkedType && linkedId) {
    if (!(await ownsArtifact(user.id, linkedType, linkedId))) throw new Error("Linked evidence not found");
    linked = true;
  }

  const score = scoreObjective(assessment, responses);
  const decision = decideEvidence(assessment, score, v.selfLevel, linked, confirmed);
  const db = getDb();
  await db.insert(schema.learningEvidence).values({
    id: newId(),
    userId: user.id,
    lessonId: lesson.id,
    disciplineId: lesson.disciplineId,
    assessmentKey: assessment.assessmentKey,
    kind: assessment.kind,
    evidenceClass: decision.evidenceClass,
    level: decision.level,
    passed: decision.passed,
    responses: JSON.stringify(responses),
    explanation: decision.explanation,
    linkedType: linked ? linkedType : null,
    linkedId: linked ? linkedId : null,
    contentRevision: learning.sourceCommit,
  });
  if (decision.grantsDiagnosticPass) {
    const t = schema.readinessOverrides;
    await db.delete(t).where(and(eq(t.userId, user.id), eq(t.lessonId, lesson.id)));
    await db.insert(t).values({ id: newId(), userId: user.id, lessonId: lesson.id, kind: "diagnostic_pass", note: assessment.assessmentKey });
  }
  revalidateLearning(lesson.id);
}

const integrationSchema = z.object({
  exerciseKey: z.string().min(1).max(300),
  level: z
    .union([z.literal(""), z.coerce.number().int().min(0).max(6)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? null : v)),
  artifact: z
    .string()
    .max(80)
    .optional()
    .transform((v) => v?.trim() || null),
  reflection: optionalText(5000),
});

function revalidateIntegration(exerciseKey: string, lessonIds: string[]) {
  revalidateLearning();
  revalidatePath("/integration");
  revalidatePath(`/integration/${encodeURIComponent(exerciseKey)}`);
  for (const id of lessonIds) revalidatePath(`/lessons/${id}`);
}

/**
 * Records an integration-exercise submission as evidence on every lesson the exercise
 * draws on. Rows of one submission share created_at, which identifies the submission.
 */
export async function submitIntegration(form: FormData) {
  const user = await requireUser();
  const v = parseForm(integrationSchema, form);
  const exercise = await getIntegrationExercise(v.exerciseKey);
  if (!exercise) throw new Error("Unknown integration exercise");
  const lessons = exercise.lessonIds.map((id) => getLesson(id)).filter((l) => l !== undefined);
  if (lessons.length === 0) throw new Error("Exercise has no lessons in this app");

  let linkedType: ArtifactType | null = null;
  let linkedId: string | null = null;
  if (v.artifact) {
    const [type, id] = v.artifact.split(":", 2);
    const parsedType = z.enum(["portfolio", "journal", "session"]).parse(type);
    if (!id || !(await ownsArtifact(user.id, parsedType, id))) throw new Error("Linked evidence not found");
    linkedType = parsedType;
    linkedId = id;
  }

  const raw = formToObject(form);
  const confirmed = exercise.assessmentCriteria.map((_, i) => i).filter((i) => raw[`criterion:${i}`] === "on");
  const decision = decideIntegrationEvidence(exercise.assessmentCriteria.length, confirmed.length, v.level, linkedType !== null);
  const createdAt = new Date().toISOString();
  const responses = JSON.stringify({ confirmedCriteria: confirmed, reflection: v.reflection ?? "" });
  await getDb()
    .insert(schema.learningEvidence)
    .values(
      lessons.map((lesson) => ({
        id: newId(),
        userId: user.id,
        lessonId: lesson.id,
        disciplineId: lesson.disciplineId,
        assessmentKey: exercise.exerciseKey,
        kind: INTEGRATION_KIND,
        evidenceClass: decision.evidenceClass,
        level: decision.level,
        passed: decision.passed,
        responses,
        explanation: decision.explanation,
        linkedType,
        linkedId,
        contentRevision: exercise.provenance.sourceCommit,
        createdAt,
      })),
    );
  revalidateIntegration(exercise.exerciseKey, lessons.map((l) => l.id));
}

/** Deletes one integration submission (all of its per-lesson rows). */
export async function deleteIntegrationSubmission(form: FormData) {
  const user = await requireUser();
  const v = parseForm(z.object({ exerciseKey: z.string().min(1).max(300), createdAt: z.string().min(1).max(40) }), form);
  const t = schema.learningEvidence;
  const removed = await getDb()
    .delete(t)
    .where(and(eq(t.userId, user.id), eq(t.kind, INTEGRATION_KIND), eq(t.assessmentKey, v.exerciseKey), eq(t.createdAt, v.createdAt)))
    .returning({ lessonId: t.lessonId });
  revalidateIntegration(v.exerciseKey, removed.map((r) => r.lessonId));
}

export async function deleteLearningEvidence(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  const t = schema.learningEvidence;
  await getDb().delete(t).where(and(eq(t.id, id), eq(t.userId, user.id)));
  revalidateLearning();
}
