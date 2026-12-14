import "server-only";
import { and, eq, sql, type SQL } from "drizzle-orm";
import type { SQLiteTable } from "drizzle-orm/sqlite-core";
import { getDb, schema } from "./db";
import { newId } from "@/lib/utils/id";
import { nowIso } from "./forms";

interface MilestoneDef {
  key: string;
  title: string;
  description: string;
  reached: (m: Metrics) => boolean;
}

interface Metrics {
  lessonsCompleted: number;
  sessionsCompleted: number;
  trainingMinutes: number;
  reviews: number;
  longestStreak: number;
  portfolioItems: number;
  assessments: number;
}

/** Automatic milestones are derived only from recorded, objective activity. */
export const MILESTONES: MilestoneDef[] = [
  { key: "lessons_1", title: "บทเรียนแรก", description: "เรียนจบบทเรียนแรก", reached: (m) => m.lessonsCompleted >= 1 },
  { key: "lessons_10", title: "สิบบทเรียน", description: "เรียนจบ 10 บทเรียน", reached: (m) => m.lessonsCompleted >= 10 },
  { key: "sessions_1", title: "ก้าวแรกในสนามฝึก", description: "ฝึกครบหนึ่งเซสชัน", reached: (m) => m.sessionsCompleted >= 1 },
  { key: "sessions_25", title: "ฝึกสม่ำเสมอ", description: "ฝึกครบ 25 เซสชัน", reached: (m) => m.sessionsCompleted >= 25 },
  { key: "training_600", title: "สิบชั่วโมงแห่งการฝึก", description: "สะสมเวลาฝึก 10 ชั่วโมง", reached: (m) => m.trainingMinutes >= 600 },
  { key: "training_6000", title: "ร้อยชั่วโมงแห่งการฝึก", description: "สะสมเวลาฝึก 100 ชั่วโมง", reached: (m) => m.trainingMinutes >= 6000 },
  { key: "reviews_100", title: "ร้อยการทบทวน", description: "ทบทวนการ์ดครบ 100 ครั้ง", reached: (m) => m.reviews >= 100 },
  { key: "streak_7", title: "เจ็ดวันต่อเนื่อง", description: "ฝึกต่อเนื่อง 7 วัน", reached: (m) => m.longestStreak >= 7 },
  { key: "streak_30", title: "สามสิบวันต่อเนื่อง", description: "ฝึกต่อเนื่อง 30 วัน", reached: (m) => m.longestStreak >= 30 },
  { key: "portfolio_1", title: "ผลงานชิ้นแรก", description: "บันทึกผลงานชิ้นแรกใน Portfolio", reached: (m) => m.portfolioItems >= 1 },
  { key: "assessment_1", title: "ประเมินตนเองครั้งแรก", description: "บันทึกการประเมินความเชี่ยวชาญครั้งแรก", reached: (m) => m.assessments >= 1 },
];

async function count(table: SQLiteTable, where: SQL | undefined): Promise<number> {
  const [row] = await getDb().select({ n: sql<number>`count(*)` }).from(table).where(where);
  return Number(row?.n ?? 0);
}

export async function evaluateMilestones(userId: string, longestStreak: number): Promise<void> {
  const db = getDb();
  const [lessonsCompleted, sessionsCompleted, reviews, portfolioItems, assessments, minutesRow] = await Promise.all([
    count(schema.lessonProgress, and(eq(schema.lessonProgress.userId, userId), eq(schema.lessonProgress.status, "completed"))),
    count(schema.trainingSessions, and(eq(schema.trainingSessions.userId, userId), eq(schema.trainingSessions.status, "completed"))),
    count(schema.reviewHistory, eq(schema.reviewHistory.userId, userId)),
    count(schema.portfolioItems, eq(schema.portfolioItems.userId, userId)),
    count(schema.masteryAssessments, eq(schema.masteryAssessments.userId, userId)),
    db
      .select({ s: sql<number>`coalesce(sum(${schema.trainingSessions.durationSeconds}),0)` })
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, userId), eq(schema.trainingSessions.status, "completed"))),
  ]);
  const metrics: Metrics = {
    lessonsCompleted,
    sessionsCompleted,
    reviews,
    portfolioItems,
    assessments,
    longestStreak,
    trainingMinutes: Math.round(Number(minutesRow[0]?.s ?? 0) / 60),
  };
  const reached = MILESTONES.filter((m) => m.reached(metrics));
  if (reached.length === 0) return;
  const now = nowIso();
  for (const m of reached) {
    await db
      .insert(schema.milestones)
      .values({
        id: newId(),
        userId,
        title: m.title,
        description: m.description,
        milestoneType: "automatic",
        metricKey: m.key,
        achievedAt: now,
      })
      .onConflictDoNothing({ target: [schema.milestones.userId, schema.milestones.metricKey] });
  }
}
