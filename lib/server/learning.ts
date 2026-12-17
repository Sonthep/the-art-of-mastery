import "server-only";
import { cache } from "react";
import { and, eq, lte } from "drizzle-orm";
import { registry } from "@/lib/content/registry";
import { availablePaths, getLessonGraph } from "@/lib/learning/runtime";
import { recommend, foundationGaps, readyToLearn, type Recommendation } from "@/lib/learning/recommend";
import type { EvidenceClass, LearnerState, OverrideKind, Progress } from "@/lib/learning/state";
import { getDb, schema } from "./db";

export interface LearnerGoals {
  lessonIds: string[];
  disciplineIds: string[];
  interestDisciplineIds: string[];
  pathKey: string | null;
}

/** All learning state for one user. Every query is scoped by userId. */
export const loadLearner = cache(async (userId: string) => {
  const db = getDb();
  const [progressRows, evidenceRows, overrideRows, goalRows] = await Promise.all([
    db.select().from(schema.lessonProgress).where(eq(schema.lessonProgress.userId, userId)),
    db.select().from(schema.learningEvidence).where(eq(schema.learningEvidence.userId, userId)),
    db.select().from(schema.readinessOverrides).where(eq(schema.readinessOverrides.userId, userId)),
    db.select().from(schema.learningGoals).where(eq(schema.learningGoals.userId, userId)),
  ]);
  const progress = new Map<string, Progress>(progressRows.map((p) => [p.lessonId, p.status === "completed" ? "completed" : "in_progress"]));
  const state: LearnerState = {
    progress,
    evidence: evidenceRows.map((e) => ({
      lessonId: e.lessonId,
      assessmentKey: e.assessmentKey,
      kind: e.kind,
      evidenceClass: e.evidenceClass as EvidenceClass,
      level: e.level,
      passed: e.passed,
      createdAt: e.createdAt,
    })),
    overrides: overrideRows.map((o) => ({ lessonId: o.lessonId, kind: o.kind as OverrideKind, createdAt: o.createdAt })),
  };
  const of = (t: string) => goalRows.filter((g) => g.goalType === t).map((g) => g.targetId);
  const goals: LearnerGoals = {
    lessonIds: of("lesson").filter((id) => registry.lessons[id]),
    disciplineIds: of("discipline"),
    interestDisciplineIds: of("interest"),
    pathKey: of("path")[0] ?? null,
  };
  const inProgressOrder = progressRows
    .filter((p) => p.status !== "completed")
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))
    .map((p) => p.lessonId);
  return { state, goals, inProgressOrder, goalRows, overrideRows, evidenceRows };
});

export async function dueReviewLessons(userId: string, today: string): Promise<string[]> {
  const rows = await getDb()
    .selectDistinct({ lessonId: schema.reviewCards.lessonId })
    .from(schema.reviewCards)
    .where(and(eq(schema.reviewCards.userId, userId), eq(schema.reviewCards.suspended, false), lte(schema.reviewCards.dueDate, today)));
  return rows.map((r) => r.lessonId).filter((id): id is string => Boolean(id && registry.lessons[id]));
}

export function activePath(pathKey: string | null) {
  const paths = availablePaths();
  const p = (pathKey && paths.find((x) => x.key === pathKey)) || paths.find((x) => x.kind === "foundation_core") || paths[0];
  return p ? { key: p.key, title: p.title, lessonIds: p.steps.map((s) => s.lessonId) } : null;
}

export interface LearningPlan {
  recommendations: Recommendation[];
  ready: string[];
  gaps: { lessonId: string; blocks: string[]; reason: string }[];
  goals: LearnerGoals;
  path: { key: string; title: string; lessonIds: string[] } | null;
  state: LearnerState;
}

/** Recomputed on every request from current state (progress, evidence, overrides, goals, reviews, time). */
export async function getLearningPlan(userId: string, today: string, availableMinutes: number | null, limit = 5): Promise<LearningPlan> {
  const [{ state, goals, inProgressOrder }, due] = await Promise.all([loadLearner(userId), dueReviewLessons(userId, today)]);
  const graph = getLessonGraph();
  const path = activePath(goals.pathKey);
  const titles = Object.fromEntries(Object.values(registry.lessons).map((l) => [l.id, l.titleTh]));
  const recommendations = recommend({
    graph,
    state,
    titles,
    inProgressOrder,
    dueReviewLessons: due,
    goals,
    activePath: path,
    availableMinutes,
    limit,
  });
  return {
    recommendations,
    ready: readyToLearn(graph, state),
    gaps: foundationGaps(graph, state, goals.lessonIds),
    goals,
    path,
    state,
  };
}
