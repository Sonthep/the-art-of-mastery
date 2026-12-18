import "server-only";
import { cache } from "react";
import { and, desc, eq, lte } from "drizzle-orm";
import { registry } from "@/lib/content/registry";
import { availablePaths, getLessonGraph, learning } from "@/lib/learning/runtime";
import type { AssessmentSpec, IntegrationExercise, LessonMeta, WithProvenance } from "@/lib/learning/contract";
import type { KnowledgeData } from "@/lib/learning/knowledge";
import { learningAssetPath } from "@/lib/learning/split";
import { loadContentJson } from "./content-assets";
import { recommend, foundationGaps, readyToLearn, type Recommendation } from "@/lib/learning/recommend";
import type { EvidenceClass, LearnerState, OverrideKind, Progress } from "@/lib/learning/state";
import { crossDisciplinary, type CrossSuggestion } from "@/lib/learning/cross";
import { skillsToPractice, type PracticeLesson, type PracticeSuggestion } from "@/lib/learning/practice";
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
  return { state, goals, inProgressOrder, progressRows, goalRows, overrideRows, evidenceRows };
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

/** Dashboard "Skills to Practice": suggestions from assessment results and goals (see lib/learning/practice.ts). */
export async function getPracticePlan(userId: string, limit = 4): Promise<PracticeSuggestion[]> {
  const { state, goals, progressRows } = await loadLearner(userId);
  const graph = getLessonGraph();
  const lessons: Record<string, PracticeLesson> = {};
  for (const l of Object.values(graph.lessons)) {
    const exercises = registry.lessons[l.id]?.exercises ?? [];
    lessons[l.id] = {
      id: l.id,
      disciplineId: l.disciplineId,
      order: l.order,
      readable: l.readable,
      exercises: exercises.map((e) => ({ id: e.id, title: e.title, estimatedMinutes: e.estimatedMinutes })),
    };
  }
  const lastActivity = Object.fromEntries(progressRows.map((p) => [p.lessonId, p.completedAt ?? p.lastReadAt]));
  return skillsToPractice({ lessons, state, assessmentIndex: learning.assessmentIndex, goals, lastActivity, limit });
}

/** Dashboard "Cross-disciplinary Application": exercises and cross-discipline links (see lib/learning/cross.ts). */
export async function getCrossPlan(userId: string, limit = 3): Promise<CrossSuggestion[]> {
  const [{ state, goals, progressRows }, exercises] = await Promise.all([loadLearner(userId), getIntegrationExercises()]);
  const titles = Object.fromEntries(Object.values(registry.lessons).map((l) => [l.id, l.titleTh]));
  const lastActivity = Object.fromEntries(progressRows.map((p) => [p.lessonId, p.completedAt ?? p.lastReadAt]));
  return crossDisciplinary({ graph: getLessonGraph(), state, exercises, titles, goals, lastActivity, limit });
}

/* ---------- Static-asset parts of the learning data (fetched on demand, cached per request) ---------- */

export const getLessonMeta = cache(async (lessonId: string): Promise<WithProvenance<LessonMeta> | null> => {
  if (!learning.lessonIndex[lessonId]) return null;
  return loadContentJson(learningAssetPath.lessonMeta(lessonId));
});

export const getLessonAssessments = cache(async (lessonId: string): Promise<WithProvenance<AssessmentSpec>[]> => {
  if (!Object.values(learning.assessmentIndex).some((a) => a.lessonId === lessonId)) return [];
  return (await loadContentJson<WithProvenance<AssessmentSpec>[]>(learningAssetPath.assessments(lessonId))) ?? [];
});

export async function getAssessment(key: string): Promise<WithProvenance<AssessmentSpec> | undefined> {
  const entry = Object.hasOwn(learning.assessmentIndex, key) ? learning.assessmentIndex[key] : undefined;
  if (!entry) return undefined;
  return (await getLessonAssessments(entry.lessonId)).find((a) => a.assessmentKey === key);
}

interface LearningExtras {
  integrationExercises: WithProvenance<IntegrationExercise>[];
  gaps: unknown[];
}

const getLearningExtras = cache(async (): Promise<LearningExtras> => {
  const empty: LearningExtras = { integrationExercises: [], gaps: [] };
  if (learning.extrasCounts.integrationExercises === 0 && learning.extrasCounts.gaps === 0) return empty;
  return (await loadContentJson<LearningExtras>(learningAssetPath.extras)) ?? empty;
});

/** Reviewed integration exercises from the curriculum handoff, in handoff order. Empty without a handoff. */
export const getIntegrationExercises = cache(async (): Promise<WithProvenance<IntegrationExercise>[]> => {
  return (await getLearningExtras()).integrationExercises.filter((e) => e.reviewStatus === "reviewed");
});

export async function getIntegrationExercise(key: string): Promise<WithProvenance<IntegrationExercise> | undefined> {
  return (await getIntegrationExercises()).find((e) => e.exerciseKey === key);
}

export type ArtifactType = "portfolio" | "journal" | "session";
export interface ArtifactOption {
  type: ArtifactType;
  id: string;
  title: string;
  /** ISO date or timestamp, for display. */
  date: string;
}

/** The learner's most recent artifacts that can back evidence, newest first per type. */
export async function recentArtifacts(userId: string, perType = 20): Promise<Record<ArtifactType, ArtifactOption[]>> {
  const db = getDb();
  const p = schema.portfolioItems;
  const j = schema.journalEntries;
  const s = schema.trainingSessions;
  const [portfolio, journal, session] = await Promise.all([
    db.select({ id: p.id, title: p.title, date: p.updatedAt }).from(p).where(eq(p.userId, userId)).orderBy(desc(p.updatedAt)).limit(perType),
    db.select({ id: j.id, title: j.title, date: j.entryDate }).from(j).where(eq(j.userId, userId)).orderBy(desc(j.entryDate), desc(j.createdAt)).limit(perType),
    db
      .select({ id: s.id, title: s.title, date: s.startedAt })
      .from(s)
      .where(and(eq(s.userId, userId), eq(s.status, "completed")))
      .orderBy(desc(s.startedAt))
      .limit(perType),
  ]);
  const tag = (type: ArtifactType) => (r: { id: string; title: string; date: string }) => ({ type, ...r });
  return { portfolio: portfolio.map(tag("portfolio")), journal: journal.map(tag("journal")), session: session.map(tag("session")) };
}

export const getKnowledgeGraph = cache(async (): Promise<KnowledgeData> => {
  if (learning.knowledgeCounts.nodes === 0) return { nodes: [], edges: [] };
  return (await loadContentJson<KnowledgeData>(learningAssetPath.knowledge)) ?? { nodes: [], edges: [] };
});
