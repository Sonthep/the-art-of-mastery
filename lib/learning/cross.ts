/**
 * Dashboard "Cross-disciplinary Application": ways to combine what the learner has studied across
 * disciplines. Deterministic: fixed rules and tie-breaks, no AI, no randomness.
 *
 * Two sources, both reviewed curriculum data (nothing is invented):
 *   1. Integration exercises the learner has started preparing for (at least one of their lessons
 *      completed or evidenced at level ≥ 2) and has not yet backed with an attached artifact.
 *      Order: a self-reported submission waiting for an artifact, then fewest lessons still to
 *      prepare, then goal relevance, then handoff order.
 *   2. Reviewed `cross_disciplinary_connection` (symmetric) and `practical_application` (directed)
 *      relationships from a studied lesson to a not-yet-completed lesson in another discipline.
 *      The reason shown is the curriculum's own reason for the link.
 *      Order: goal relevance, most recent activity on the studied lesson, curriculum order.
 * Exercises come first (at most `maxExercises`), connections fill the rest. Nothing is locked.
 */
import type { LessonGraph } from "./graph";
import { relatedEdges } from "./graph";
import { exerciseStatus } from "./integration";
import type { LearnerState } from "./state";
import { masteryOf, progressOf } from "./state";

export interface CrossExercise {
  exerciseKey: string;
  title: string;
  lessonIds: string[];
  disciplineIds: string[];
}

export type ExerciseStage = "confirm" | "ready" | "preparing";

export const EXERCISE_STAGE_LABEL: Record<ExerciseStage, string> = {
  confirm: "แนบผลงาน",
  ready: "พร้อมทำ",
  preparing: "กำลังเตรียม",
};

export interface ExerciseSuggestion {
  type: "exercise";
  exerciseKey: string;
  title: string;
  disciplineIds: string[];
  stage: ExerciseStage;
  prepared: number;
  total: number;
  missingLessonIds: string[];
  reason: string;
  href: string;
  goal: boolean;
}

export interface ConnectionSuggestion {
  type: "connection";
  relation: "cross_disciplinary_connection" | "practical_application";
  fromLessonId: string;
  toLessonId: string;
  reason: string;
  href: string;
  goal: boolean;
}

export type CrossSuggestion = ExerciseSuggestion | ConnectionSuggestion;

export interface CrossInput {
  graph: LessonGraph;
  state: LearnerState;
  /** Reviewed integration exercises, in handoff order. */
  exercises: CrossExercise[];
  titles: Record<string, string>;
  goals: { lessonIds: string[]; disciplineIds: string[] };
  /** Latest activity per lesson (ISO time); evidence times are added automatically. */
  lastActivity?: Record<string, string>;
  limit?: number;
  maxExercises?: number;
}

const CONNECTION_TYPES = ["cross_disciplinary_connection", "practical_application"] as const;

/** Completed, or with evidence of at least Understanding (level 2): same bar as integration preparation. */
export function isStudied(state: LearnerState, lessonId: string): boolean {
  if (progressOf(state, lessonId) === "completed") return true;
  const m = masteryOf(state, lessonId).level;
  return m !== null && m >= 2;
}

export function crossDisciplinary(input: CrossInput): CrossSuggestion[] {
  const { graph, state, titles } = input;
  const limit = input.limit ?? 3;
  const maxExercises = input.maxExercises ?? 2;
  const goalLessons = new Set(input.goals.lessonIds);
  const goalDisciplines = new Set(input.goals.disciplineIds);
  const t = (id: string) => titles[id] ?? id;
  const readable = (id: string) => Boolean(graph.lessons[id]?.readable);
  const lessonGoal = (id: string) => goalLessons.has(id) || goalDisciplines.has(graph.lessons[id]?.disciplineId ?? "");

  const recent: Record<string, string> = { ...(input.lastActivity ?? {}) };
  for (const e of state.evidence) if ((recent[e.lessonId] ?? "") < e.createdAt) recent[e.lessonId] = e.createdAt;

  // 1. integration exercises
  const exercises: (ExerciseSuggestion & { index: number })[] = [];
  input.exercises.forEach((ex, index) => {
    const s = exerciseStatus(ex, state, readable);
    if (s.lessonIds.length === 0 || s.preparedLessonIds.length === 0 || s.bestLinkedLevel !== null) return;
    const missing = s.lessonIds.filter((id) => !s.preparedLessonIds.includes(id));
    const stage: ExerciseStage = s.bestSelfReportedLevel !== null ? "confirm" : missing.length === 0 ? "ready" : "preparing";
    const goal = ex.lessonIds.some((id) => goalLessons.has(id)) || ex.disciplineIds.some((d) => goalDisciplines.has(d));
    const reason =
      stage === "confirm"
        ? `คุณบันทึกผลแบบประเมินตนเองไว้ที่ระดับ ${s.bestSelfReportedLevel} — แนบผลงานเพื่อให้นับเป็นหลักฐาน`
        : stage === "ready"
          ? `คุณเตรียมบทที่เกี่ยวข้องครบ ${s.lessonIds.length} บทแล้ว — พร้อมนำความรู้จากหลายศาสตร์มาใช้ร่วมกันในสถานการณ์จริง`
          : `เตรียมแล้ว ${s.preparedLessonIds.length}/${s.lessonIds.length} บท · ยังขาด ${missing.map((id) => `"${t(id)}"`).join(", ")}`;
    exercises.push({
      type: "exercise",
      exerciseKey: ex.exerciseKey,
      title: ex.title,
      disciplineIds: ex.disciplineIds,
      stage,
      prepared: s.preparedLessonIds.length,
      total: s.lessonIds.length,
      missingLessonIds: missing,
      reason: goal ? `${reason} · เกี่ยวกับเป้าหมายของคุณ` : reason,
      href: `/integration/${encodeURIComponent(ex.exerciseKey)}`,
      goal,
      index,
    });
  });
  const stageRank = { confirm: 0, ready: 1, preparing: 2 } as const;
  exercises.sort(
    (a, b) =>
      stageRank[a.stage] - stageRank[b.stage] ||
      a.missingLessonIds.length - b.missingLessonIds.length ||
      Number(b.goal) - Number(a.goal) ||
      a.index - b.index,
  );
  const chosen: CrossSuggestion[] = exercises.slice(0, maxExercises).map(({ index: _index, ...rest }) => rest);

  // 2. cross-discipline connections from studied lessons
  const studied = Object.keys(graph.lessons).filter((id) => isStudied(state, id));
  const candidates: (ConnectionSuggestion & { fromRecent: string; order: number })[] = [];
  for (const from of studied) {
    for (const e of relatedEdges(graph, from, [...CONNECTION_TYPES])) {
      if (e.reviewStatus !== "reviewed") continue;
      const to = e.source === from ? e.target : e.source;
      const a = graph.lessons[from];
      const b = graph.lessons[to];
      if (!a || !b || !b.readable || a.disciplineId === b.disciplineId) continue;
      if (progressOf(state, to) === "completed") continue;
      candidates.push({
        type: "connection",
        relation: e.type as ConnectionSuggestion["relation"],
        fromLessonId: from,
        toLessonId: to,
        reason: e.reason,
        href: `/lessons/${to}`,
        goal: lessonGoal(to),
        fromRecent: recent[from] ?? "",
        order: b.order,
      });
    }
  }
  candidates.sort(
    (x, y) =>
      Number(y.goal) - Number(x.goal) ||
      y.fromRecent.localeCompare(x.fromRecent) ||
      x.order - y.order ||
      x.fromLessonId.localeCompare(y.fromLessonId),
  );
  const usedTargets = new Set<string>();
  for (const c of candidates) {
    if (chosen.length >= limit) break;
    if (usedTargets.has(c.toLessonId)) continue;
    usedTargets.add(c.toLessonId);
    const { fromRecent: _r, order: _o, ...rest } = c;
    chosen.push(rest);
  }
  return chosen.slice(0, limit);
}
