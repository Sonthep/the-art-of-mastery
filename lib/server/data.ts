import "server-only";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { isReadable, lessonsOf, registry } from "@/lib/content/registry";
import type { RegistryLesson } from "@/lib/content/schema";
import { addDays, computeStreak } from "@/lib/utils/dates";
import { getDb, schema } from "./db";

export type LessonProgressRow = typeof schema.lessonProgress.$inferSelect;

export async function getProgressMap(userId: string): Promise<Map<string, LessonProgressRow>> {
  const rows = await getDb().select().from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, userId));
  return new Map(rows.map((r) => [r.lessonId, r]));
}

export async function getBookmarkSet(userId: string, targetType: string): Promise<Set<string>> {
  const rows = await getDb()
    .select({ targetId: schema.bookmarks.targetId })
    .from(schema.bookmarks)
    .where(and(eq(schema.bookmarks.userId, userId), eq(schema.bookmarks.targetType, targetType)));
  return new Set(rows.map((r) => r.targetId));
}

/**
 * Recommended next lessons: lessons already in progress first, then readable
 * lessons in curriculum order whose prerequisites are all completed.
 */
export function recommendNext(progress: Map<string, LessonProgressRow>, limit = 3): RegistryLesson[] {
  const completed = new Set([...progress.values()].filter((p) => p.status === "completed").map((p) => p.lessonId));
  const inProgress = [...progress.values()]
    .filter((p) => p.status !== "completed")
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))
    .map((p) => registry.lessons[p.lessonId])
    .filter((l): l is RegistryLesson => Boolean(l && isReadable(l)));
  const fresh = lessonsOf(
    (l) => isReadable(l) && !completed.has(l.id) && !progress.has(l.id) && l.prerequisites.every((p) => completed.has(p)),
  );
  // Prefer breadth: one lesson per discipline before repeating a discipline.
  const seen = new Set<string>();
  const breadthFirst = [...fresh.filter((l) => !seen.has(l.disciplineId) && seen.add(l.disciplineId)), ...fresh];
  const out: RegistryLesson[] = [];
  for (const l of [...inProgress, ...breadthFirst]) {
    if (!out.some((o) => o.id === l.id)) out.push(l);
    if (out.length >= limit) break;
  }
  return out;
}

/** Days on which any deliberate practice happened: training, review, or lesson completion. */
export async function getActiveDays(userId: string, since: string): Promise<Set<string>> {
  const db = getDb();
  const [sessions, reviews] = await Promise.all([
    db
      .selectDistinct({ d: schema.trainingSessions.localDate })
      .from(schema.trainingSessions)
      .where(
        and(
          eq(schema.trainingSessions.userId, userId),
          eq(schema.trainingSessions.status, "completed"),
          gte(schema.trainingSessions.localDate, since),
        ),
      ),
    db
      .selectDistinct({ d: schema.reviewHistory.localDate })
      .from(schema.reviewHistory)
      .where(and(eq(schema.reviewHistory.userId, userId), gte(schema.reviewHistory.localDate, since))),
  ]);
  return new Set([...sessions.map((s) => s.d), ...reviews.map((r) => r.d)]);
}

export async function getStreak(userId: string, today: string) {
  const days = await getActiveDays(userId, addDays(today, -400));
  return computeStreak(days, today);
}

export async function getTrainingMinutesByDay(userId: string, from: string, to: string): Promise<Map<string, number>> {
  const rows = await getDb()
    .select({ d: schema.trainingSessions.localDate, secs: sql<number>`sum(${schema.trainingSessions.durationSeconds})` })
    .from(schema.trainingSessions)
    .where(
      and(
        eq(schema.trainingSessions.userId, userId),
        eq(schema.trainingSessions.status, "completed"),
        gte(schema.trainingSessions.localDate, from),
        lte(schema.trainingSessions.localDate, to),
      ),
    )
    .groupBy(schema.trainingSessions.localDate);
  return new Map(rows.map((r) => [r.d, Math.round((r.secs ?? 0) / 60)]));
}

export async function countDueCards(userId: string, today: string): Promise<number> {
  const [row] = await getDb()
    .select({ n: sql<number>`count(*)` })
    .from(schema.reviewCards)
    .where(
      and(
        eq(schema.reviewCards.userId, userId),
        eq(schema.reviewCards.suspended, false),
        lte(schema.reviewCards.dueDate, today),
      ),
    );
  return row?.n ?? 0;
}

/** Latest mastery assessment per skill key. */
export async function getLatestMastery(userId: string) {
  const rows = await getDb()
    .select()
    .from(schema.masteryAssessments)
    .where(eq(schema.masteryAssessments.userId, userId))
    .orderBy(desc(schema.masteryAssessments.assessedAt));
  const latest = new Map<string, (typeof rows)[number]>();
  for (const r of rows) if (!latest.has(r.skillKey)) latest.set(r.skillKey, r);
  return latest;
}

export function lessonTitle(id: string | null | undefined): string | null {
  if (!id) return null;
  const l = registry.lessons[id];
  return l ? l.titleTh : null;
}

export function disciplineTitle(id: string | null | undefined): string | null {
  if (!id) return null;
  return registry.disciplines.find((d) => d.id === id)?.titleTh ?? null;
}
