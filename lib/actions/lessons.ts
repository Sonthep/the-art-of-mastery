"use server";

import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getConcept, getLesson, getReference } from "@/lib/content/registry";
import { initialCard } from "@/lib/domain/srs";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, parseForm, tagsField, text } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

function assertLesson(lessonId: string) {
  const lesson = getLesson(lessonId);
  if (!lesson) throw new Error("Unknown lesson");
  return lesson;
}

const progressSchema = z.object({
  lessonId: z.string().max(200),
  percent: z.number().int().min(0).max(100),
  secondsDelta: z.number().int().min(0).max(300),
});

/** Records reading progress. Progress only ever increases; time accumulates. */
export async function recordLessonProgress(input: { lessonId: string; percent: number; secondsDelta: number }) {
  const user = await requireUser();
  const v = progressSchema.parse(input);
  const lesson = assertLesson(v.lessonId);
  const now = nowIso();
  const t = schema.lessonProgress;
  await getDb()
    .insert(t)
    .values({
      id: newId(),
      userId: user.id,
      lessonId: lesson.id,
      disciplineId: lesson.disciplineId,
      status: "in_progress",
      progressPercent: v.percent,
      timeSpentSeconds: v.secondsDelta,
      lastReadAt: now,
    })
    .onConflictDoUpdate({
      target: [t.userId, t.lessonId],
      set: {
        progressPercent: sql`max(${t.progressPercent}, ${v.percent})`,
        timeSpentSeconds: sql`${t.timeSpentSeconds} + ${v.secondsDelta}`,
        lastReadAt: now,
      },
    });
}

/**
 * Marks a lesson completed (or reopens it). Completion is a progress signal only —
 * it never changes mastery levels, which require a separate assessment with evidence.
 */
export async function setLessonCompleted(lessonId: string, completed: boolean) {
  const user = await requireUser();
  const lesson = assertLesson(z.string().max(200).parse(lessonId));
  const now = nowIso();
  const t = schema.lessonProgress;
  await getDb()
    .insert(t)
    .values({
      id: newId(),
      userId: user.id,
      lessonId: lesson.id,
      disciplineId: lesson.disciplineId,
      status: completed ? "completed" : "in_progress",
      progressPercent: completed ? 100 : 0,
      completedAt: completed ? now : null,
      lastReadAt: now,
    })
    .onConflictDoUpdate({
      target: [t.userId, t.lessonId],
      set: completed
        ? { status: "completed", progressPercent: 100, completedAt: now, lastReadAt: now }
        : { status: "in_progress", completedAt: null, lastReadAt: now },
    });
  revalidatePath(`/lessons/${lesson.id}`);
  revalidatePath("/");
  revalidatePath("/dashboard");
  revalidatePath("/sanctuary");
  revalidatePath("/curriculum");
}

const bookmarkSchema = z.object({
  targetType: z.enum(["lesson", "concept", "reference", "custom_node"]),
  targetId: z.string().min(1).max(200),
});

export async function toggleBookmark(targetType: string, targetId: string): Promise<boolean> {
  const user = await requireUser();
  const v = bookmarkSchema.parse({ targetType, targetId });
  if (v.targetType === "lesson") assertLesson(v.targetId);
  if (v.targetType === "concept" && !getConcept(v.targetId)) throw new Error("Unknown concept");
  if (v.targetType === "reference" && !getReference(v.targetId)) throw new Error("Unknown reference");
  const db = getDb();
  const where = and(
    eq(schema.bookmarks.userId, user.id),
    eq(schema.bookmarks.targetType, v.targetType),
    eq(schema.bookmarks.targetId, v.targetId),
  );
  const existing = await db.query.bookmarks.findFirst({ where });
  if (existing) {
    await db.delete(schema.bookmarks).where(where);
  } else {
    await db.insert(schema.bookmarks).values({ id: newId(), userId: user.id, targetType: v.targetType, targetId: v.targetId });
  }
  revalidatePath("/curriculum");
  revalidatePath("/");
  revalidatePath("/dashboard");
  return !existing;
}

const highlightSchema = z.object({
  lessonId: z.string().max(200),
  text: z.string().trim().min(2).max(1000),
  note: z.string().trim().max(2000).optional(),
});

export async function addHighlight(input: { lessonId: string; text: string; note?: string }) {
  const user = await requireUser();
  const v = highlightSchema.parse(input);
  assertLesson(v.lessonId);
  const id = newId();
  await getDb()
    .insert(schema.highlights)
    .values({ id, userId: user.id, lessonId: v.lessonId, text: v.text, note: v.note || null });
  return { id, text: v.text, note: v.note ?? null };
}

export async function deleteHighlight(id: string) {
  const user = await requireUser();
  await getDb()
    .delete(schema.highlights)
    .where(and(eq(schema.highlights.id, z.string().max(64).parse(id)), eq(schema.highlights.userId, user.id)));
}

const noteSchema = z.object({
  lessonId: z.string().max(200).optional(),
  title: text(200),
  body: z.string().max(50_000).default(""),
  tags: tagsField,
  redirectTo: z.string().optional(),
});

export async function createNote(form: FormData) {
  const user = await requireUser();
  const v = parseForm(noteSchema, form);
  const lesson = v.lessonId ? assertLesson(v.lessonId) : null;
  await getDb().insert(schema.notes).values({
    id: newId(),
    userId: user.id,
    lessonId: lesson?.id ?? null,
    disciplineId: lesson?.disciplineId ?? null,
    title: v.title,
    body: v.body,
    tags: v.tags,
  });
  if (lesson) revalidatePath(`/lessons/${lesson.id}`);
  revalidatePath("/notes");
}

const updateNoteSchema = z.object({ id: z.string().max(64), title: text(200), body: z.string().max(50_000).default(""), tags: tagsField });

export async function updateNote(form: FormData) {
  const user = await requireUser();
  const v = parseForm(updateNoteSchema, form);
  await getDb()
    .update(schema.notes)
    .set({ title: v.title, body: v.body, tags: v.tags, updatedAt: nowIso() })
    .where(and(eq(schema.notes.id, v.id), eq(schema.notes.userId, user.id)));
  revalidatePath("/notes");
}

export async function deleteNote(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  const row = await getDb().query.notes.findFirst({ where: and(eq(schema.notes.id, id), eq(schema.notes.userId, user.id)) });
  await getDb().delete(schema.notes).where(and(eq(schema.notes.id, id), eq(schema.notes.userId, user.id)));
  if (row?.lessonId) revalidatePath(`/lessons/${row.lessonId}`);
  revalidatePath("/notes");
}

/** Creates review cards from a lesson's active-recall questions (idempotent per question). */
export async function addRecallCards(lessonId: string): Promise<number> {
  const { user, settings, today } = await getContext();
  const lesson = assertLesson(z.string().max(200).parse(lessonId));
  const init = initialCard(today, settings.reviewIntervals);
  const db = getDb();
  let created = 0;
  for (const [i, r] of lesson.recall.entries()) {
    const res = await db
      .insert(schema.reviewCards)
      .values({
        id: newId(),
        userId: user.id,
        lessonId: lesson.id,
        disciplineId: lesson.disciplineId,
        sourceKey: `${lesson.id}#${i}`,
        prompt: r.q,
        answer: r.a,
        stepIndex: init.stepIndex,
        intervalDays: init.intervalDays,
        dueDate: init.dueDate,
      })
      .onConflictDoNothing({ target: [schema.reviewCards.userId, schema.reviewCards.sourceKey] });
    created += res.meta.changes ?? 0;
  }
  revalidatePath("/review");
  revalidatePath(`/lessons/${lesson.id}`);
  return created;
}
