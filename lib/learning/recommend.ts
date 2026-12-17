/**
 * Deterministic, rule-based recommendation engine. No AI, no randomness, no
 * hidden weights: rules run in a fixed priority order and ties break by
 * curriculum order, so the same inputs always give the same list.
 *
 * Rule order (engineering default; to be reconciled with the curriculum team's
 * recommendation-rules.md — see docs/learning-architecture/engineering/INTEGRATION.md):
 *   1. review       – lessons with spaced-repetition cards due today
 *   2. continue     – lessons in progress, most recently read first
 *   3. goal         – a goal lesson whose enforced foundations are met
 *   4. prerequisite – the next unmet foundation of a goal lesson (foundations first)
 *   5. path         – the next step of the active learning path that is not blocked
 *   6. continuation – an `advanced_continuation` of a completed lesson
 *   7. interest     – an unstarted lesson in a discipline the learner marked as an interest
 *   8. available    – fallback (the pre-existing dashboard behaviour): unstarted lessons whose listed
 *                     prerequisites are all completed, one per discipline, in curriculum order
 * Time fit is a tie-break inside a rule, never a filter. Completed lessons are never
 * recommended to learn again (only to review). Every item has a reason and a link.
 * The learner can always open any lesson manually; recommendations never lock anything.
 */
import type { LessonGraph } from "./graph";
import { prerequisiteChain, relatedEdges } from "./graph";
import type { LearnerState } from "./state";
import { progressOf, readinessOf } from "./state";

export type RecommendationKind = "review" | "continue" | "goal" | "prerequisite" | "path" | "continuation" | "interest" | "available";

export interface Recommendation {
  lessonId: string;
  kind: RecommendationKind;
  reason: string;
  href: string;
  rank: number;
}

export interface RecommendationInput {
  graph: LessonGraph;
  state: LearnerState;
  titles: Record<string, string>;
  /** Lessons in progress, most recent first (from lesson_progress.last_read_at). */
  inProgressOrder: string[];
  /** Lesson ids that have review cards due today. */
  dueReviewLessons: string[];
  goals: { lessonIds: string[]; disciplineIds: string[]; interestDisciplineIds: string[] };
  /** Ordered lesson ids of the active path (guidance only). */
  activePath: { title: string; lessonIds: string[] } | null;
  /** Minutes available today, if known; used only to break ties. */
  availableMinutes: number | null;
  limit?: number;
}

const RANK: Record<RecommendationKind, number> = {
  review: 1,
  continue: 2,
  goal: 3,
  prerequisite: 4,
  path: 5,
  continuation: 6,
  interest: 7,
  available: 8,
};

export function recommend(input: RecommendationInput): Recommendation[] {
  const { graph, state, titles } = input;
  const limit = input.limit ?? 5;
  const out: Recommendation[] = [];
  const used = new Set<string>();
  const t = (id: string) => titles[id] ?? id;
  const learnable = (id: string) => {
    const l = graph.lessons[id];
    return Boolean(l?.readable) && progressOf(state, id) !== "completed";
  };
  const byOrder = (a: string, b: string) => {
    const la = graph.lessons[a];
    const lb = graph.lessons[b];
    if (input.availableMinutes !== null && la && lb) {
      const fa = la.estimatedMinutes <= input.availableMinutes ? 0 : 1;
      const fb = lb.estimatedMinutes <= input.availableMinutes ? 0 : 1;
      if (fa !== fb) return fa - fb;
    }
    return (la?.order ?? 0) - (lb?.order ?? 0);
  };
  const push = (lessonId: string, kind: RecommendationKind, reason: string, href = `/lessons/${lessonId}`) => {
    const key = kind === "review" ? `review:${lessonId}` : lessonId;
    if (used.has(key)) return;
    used.add(key);
    out.push({ lessonId, kind, reason, href, rank: RANK[kind] });
  };
  const fit = (id: string) => {
    const l = graph.lessons[id];
    return input.availableMinutes !== null && l && l.estimatedMinutes <= input.availableMinutes
      ? ` · ใช้ราว ${l.estimatedMinutes} นาที เหมาะกับเวลาที่มีวันนี้`
      : "";
  };

  // 1. review
  for (const id of [...new Set(input.dueReviewLessons)].sort(byOrder))
    push(id, "review", `มีคำถามทบทวนจากบท "${t(id)}" ถึงกำหนดวันนี้ — ทบทวนก่อนลืม`, "/review");

  // 2. continue
  for (const id of input.inProgressOrder)
    if (learnable(id)) push(id, "continue", `คุณเริ่มบท "${t(id)}" ไว้แล้ว — เรียนต่อให้จบก่อนเริ่มบทใหม่`);

  // 3–4. goals
  const goalLessons = [...new Set(input.goals.lessonIds)].filter((id) => graph.lessons[id]);
  for (const goal of goalLessons.sort(byOrder)) {
    if (progressOf(state, goal) === "completed") continue;
    const r = readinessOf(graph, state, goal);
    if (r.readiness === "ready_to_learn" || r.readiness === "not_assessed") {
      if (learnable(goal)) push(goal, "goal", `บท "${t(goal)}" อยู่ในเป้าหมายของคุณ และ${r.explanation}${fit(goal)}`);
      continue;
    }
    for (const pre of prerequisiteChain(graph, goal)) {
      if (!learnable(pre)) continue;
      const pr = readinessOf(graph, state, pre);
      if (pr.readiness === "foundation_needed" || pr.readiness === "partially_ready") continue; // its own foundations come first in the chain
      const direct = r.prerequisites.find((p) => p.lessonId === pre);
      const satisfied = direct?.satisfied ?? false;
      if (satisfied) continue;
      const because = direct ? `: ${direct.reason}` : " (เป็นพื้นฐานของพื้นฐานที่บทนั้นต้องใช้)";
      push(pre, "prerequisite", `แนะนำให้ศึกษา "${t(pre)}" ก่อน เพราะบท "${t(goal)}" ที่คุณตั้งเป้าไว้อาศัยความรู้นี้${because}`);
      break; // one foundation per goal at a time keeps the list actionable
    }
  }

  // 5. active path
  if (input.activePath) {
    const next = input.activePath.lessonIds.find((id) => {
      if (!learnable(id)) return false;
      const r = readinessOf(graph, state, id).readiness;
      return r !== "foundation_needed";
    });
    if (next) push(next, "path", `ขั้นถัดไปของเส้นทาง "${input.activePath.title}"${fit(next)}`);
  }

  // 6. continuations of completed lessons
  const completed = [...state.progress.entries()].filter(([, p]) => p === "completed").map(([id]) => id).sort(byOrder);
  const continuations: { id: string; from: string; reason: string }[] = [];
  for (const from of completed)
    for (const e of relatedEdges(graph, from, ["advanced_continuation"]))
      if (learnable(e.target) && readinessOf(graph, state, e.target).readiness !== "foundation_needed")
        continuations.push({ id: e.target, from, reason: e.reason });
  for (const c of continuations.sort((a, b) => byOrder(a.id, b.id)))
    push(c.id, "continuation", `ต่อยอดจากบท "${t(c.from)}" ที่คุณเรียนจบแล้ว: ${c.reason}`);

  // 7. interests: the earliest unstarted, unblocked lesson per interest discipline
  for (const d of input.goals.interestDisciplineIds) {
    const candidate = Object.values(graph.lessons)
      .filter((l) => l.disciplineId === d && learnable(l.id) && progressOf(state, l.id) === "not_started")
      .map((l) => l.id)
      .filter((id) => readinessOf(graph, state, id).readiness !== "foundation_needed")
      .sort(byOrder)[0];
    if (candidate) push(candidate, "interest", `ตรงกับศาสตร์ที่คุณสนใจ${fit(candidate)}`);
  }

  // 8. available: breadth-first fallback so a new learner always has a few honest starting points
  if (out.length < limit) {
    const seenDisciplines = new Set<string>();
    const candidates = Object.values(graph.lessons)
      .filter((l) => learnable(l.id) && progressOf(state, l.id) === "not_started")
      .filter((l) => l.prerequisites.every((p) => progressOf(state, p) === "completed"))
      .filter((l) => readinessOf(graph, state, l.id).readiness !== "foundation_needed")
      .sort((a, b) => a.order - b.order);
    for (const l of candidates) {
      if (out.length >= limit) break;
      if (seenDisciplines.has(l.disciplineId) || used.has(l.id)) continue;
      seenDisciplines.add(l.disciplineId);
      push(
        l.id,
        "available",
        l.prerequisites.length
          ? `พร้อมเริ่ม: คุณเรียนบทที่ควรเรียนก่อนครบแล้ว${fit(l.id)}`
          : `บทเริ่มต้นของศาสตร์นี้ ไม่มีบทที่ต้องเรียนก่อน${fit(l.id)}`,
      );
    }
  }

  return out.sort((a, b) => a.rank - b.rank).slice(0, limit);
}

/** Lessons whose enforced foundations are all met and that have not been started. */
export function readyToLearn(graph: LessonGraph, state: LearnerState, limit = 6): string[] {
  return Object.values(graph.lessons)
    .filter((l) => l.readable && progressOf(state, l.id) === "not_started")
    .filter((l) => {
      const r = readinessOf(graph, state, l.id);
      return r.readiness === "ready_to_learn" && r.prerequisites.length > 0;
    })
    .sort((a, b) => a.order - b.order)
    .slice(0, limit)
    .map((l) => l.id);
}

/** Foundations that block at least one goal lesson, with the goals they block. */
export function foundationGaps(
  graph: LessonGraph,
  state: LearnerState,
  goalLessonIds: string[],
): { lessonId: string; blocks: string[]; reason: string }[] {
  const gaps = new Map<string, { lessonId: string; blocks: string[]; reason: string }>();
  for (const goal of goalLessonIds) {
    const r = readinessOf(graph, state, goal);
    for (const p of r.prerequisites)
      if (!p.satisfied) {
        const g = gaps.get(p.lessonId) ?? { lessonId: p.lessonId, blocks: [], reason: p.reason };
        g.blocks.push(goal);
        gaps.set(p.lessonId, g);
      }
  }
  return [...gaps.values()].sort((a, b) => (graph.lessons[a.lessonId]?.order ?? 0) - (graph.lessons[b.lessonId]?.order ?? 0));
}
