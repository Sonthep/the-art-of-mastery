/**
 * "Skills to Practice": deterministic practice suggestions from assessment results and goals.
 * No AI, no randomness: fixed rules, fixed tie-breaks, so the same state always gives the same list.
 *
 * Rules, in priority order (one suggestion per lesson):
 *   1. retry – the latest attempt at a non-diagnostic assessment did not pass, and no later attempt
 *              at that assessment passed. Diagnostic misses are a readiness signal ("learn the
 *              foundation"), which Recommended Next already handles, so they are not repeated here.
 *   2. apply – the learner has studied a lesson (completed it, or passed a recall/understanding check)
 *              but has no practical evidence for it yet (verified lesson mastery below 3). Reading
 *              completion and objective checks are not mastery, so the next step is to practise and
 *              attach an artifact. Uses the lesson's practice → transfer → reflection assessment, or
 *              else its Training Ground exercise. Lessons with neither are skipped rather than invented.
 * Within each rule: goal lessons first, then lessons in goal disciplines, then most recent activity,
 * then curriculum order. Nothing is locked; these are suggestions.
 */
import type { LearnerState } from "./state";
import { masteryOf, progressOf } from "./state";

export const ASSESSMENT_KIND_LABEL: Record<string, string> = {
  diagnostic: "ประเมินความพร้อม",
  recall: "ทบทวนความจำ",
  understanding: "ความเข้าใจ",
  practice: "ฝึกปฏิบัติ",
  transfer: "ถ่ายโอนความรู้",
  reflection: "สะท้อนคิด",
};

/** Assessment kinds that can carry practical (level ≥ 3) evidence, in order of preference. */
export const APPLICATION_KINDS = ["practice", "transfer", "reflection"] as const;

export type PracticeKind = "retry" | "apply";

export const PRACTICE_KIND_LABEL: Record<PracticeKind, string> = {
  retry: "ลองอีกครั้ง",
  apply: "ฝึกนำไปใช้",
};

export type PracticeActivity =
  | { type: "assessment"; assessmentKey: string; assessmentKind: string }
  | { type: "exercise"; exerciseId: string; title: string; estimatedMinutes: number };

export interface PracticeSuggestion {
  lessonId: string;
  kind: PracticeKind;
  activity: PracticeActivity;
  reason: string;
  href: string;
  /** "lesson" = the lesson is a learning goal, "discipline" = its discipline is; null = neither. */
  goal: "lesson" | "discipline" | null;
}

export interface PracticeLesson {
  id: string;
  disciplineId: string;
  order: number;
  readable: boolean;
  exercises: { id: string; title: string; estimatedMinutes: number }[];
}

export interface PracticeInput {
  lessons: Record<string, PracticeLesson>;
  state: LearnerState;
  /** assessmentKey → { lessonId, kind }, as in the compiled learning index. */
  assessmentIndex: Record<string, { lessonId: string; kind: string }>;
  goals: { lessonIds: string[]; disciplineIds: string[] };
  /** Latest activity per lesson (ISO time, e.g. completedAt); evidence times are added automatically. */
  lastActivity?: Record<string, string>;
  limit?: number;
}

export function skillsToPractice(input: PracticeInput): PracticeSuggestion[] {
  const { lessons, state, assessmentIndex } = input;
  const limit = input.limit ?? 4;
  const goalLessons = new Set(input.goals.lessonIds);
  const goalDisciplines = new Set(input.goals.disciplineIds);

  const goalOf = (id: string): PracticeSuggestion["goal"] =>
    goalLessons.has(id) ? "lesson" : goalDisciplines.has(lessons[id]?.disciplineId ?? "") ? "discipline" : null;
  const goalRank = (id: string) => {
    const g = goalOf(id);
    return g === "lesson" ? 0 : g === "discipline" ? 1 : 2;
  };

  const recent: Record<string, string> = { ...(input.lastActivity ?? {}) };
  for (const e of state.evidence) if ((recent[e.lessonId] ?? "") < e.createdAt) recent[e.lessonId] = e.createdAt;

  const byPriority = (a: string, b: string) =>
    goalRank(a) - goalRank(b) ||
    (recent[b] ?? "").localeCompare(recent[a] ?? "") ||
    (lessons[a]?.order ?? 0) - (lessons[b]?.order ?? 0) ||
    a.localeCompare(b);

  const goalNote = (id: string) =>
    goalOf(id) === "lesson" ? " · บทนี้อยู่ในเป้าหมายของคุณ" : goalOf(id) === "discipline" ? " · อยู่ในศาสตร์ที่คุณตั้งเป้าไว้" : "";

  const assessHref = (lessonId: string, key: string) => `/lessons/${lessonId}/assess/${encodeURIComponent(key)}`;

  // 1. retry: latest attempt per assessment failed (evidence is append-only, so order by time).
  const latest = new Map<string, (typeof state.evidence)[number]>();
  for (const e of state.evidence) {
    if (!e.assessmentKey || !assessmentIndex[e.assessmentKey]) continue;
    const prev = latest.get(e.assessmentKey);
    if (!prev || prev.createdAt <= e.createdAt) latest.set(e.assessmentKey, e);
  }
  const retries = new Map<string, PracticeSuggestion>();
  for (const [key, e] of [...latest.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const kind = assessmentIndex[key]!.kind;
    if (kind === "diagnostic" || e.passed !== false) continue;
    if (!lessons[e.lessonId]?.readable || retries.has(e.lessonId)) continue;
    retries.set(e.lessonId, {
      lessonId: e.lessonId,
      kind: "retry",
      activity: { type: "assessment", assessmentKey: key, assessmentKind: kind },
      reason: `ครั้งล่าสุดที่ทำแบบประเมิน "${ASSESSMENT_KIND_LABEL[kind] ?? kind}" ของบทนี้ยังไม่ผ่าน — ทบทวนเนื้อหาแล้วลองใหม่${goalNote(e.lessonId)}`,
      href: assessHref(e.lessonId, key),
      goal: goalOf(e.lessonId),
    });
  }

  // 2. apply: studied, but no practical evidence yet.
  const assessmentsByLesson = new Map<string, { key: string; kind: string }[]>();
  for (const [key, v] of Object.entries(assessmentIndex)) {
    const list = assessmentsByLesson.get(v.lessonId) ?? [];
    list.push({ key, kind: v.kind });
    assessmentsByLesson.set(v.lessonId, list);
  }
  const applies = new Map<string, PracticeSuggestion>();
  for (const lesson of Object.values(lessons)) {
    if (!lesson.readable || retries.has(lesson.id)) continue;
    const m = masteryOf(state, lesson.id);
    const studied = progressOf(state, lesson.id) === "completed" || (m.level !== null && m.level >= 1);
    if (!studied || (m.level !== null && m.level >= 3)) continue;

    const candidates = (assessmentsByLesson.get(lesson.id) ?? [])
      .filter((a) => (APPLICATION_KINDS as readonly string[]).includes(a.kind))
      .sort(
        (a, b) =>
          APPLICATION_KINDS.indexOf(a.kind as (typeof APPLICATION_KINDS)[number]) -
            APPLICATION_KINDS.indexOf(b.kind as (typeof APPLICATION_KINDS)[number]) || a.key.localeCompare(b.key),
      );
    const exercise = lesson.exercises[0];
    let activity: PracticeActivity;
    let href: string;
    if (candidates[0]) {
      activity = { type: "assessment", assessmentKey: candidates[0].key, assessmentKind: candidates[0].kind };
      href = assessHref(lesson.id, candidates[0].key);
    } else if (exercise) {
      activity = { type: "exercise", exerciseId: exercise.id, title: exercise.title, estimatedMinutes: exercise.estimatedMinutes };
      href = `/training/exercise/${exercise.id}`;
    } else continue;

    const because =
      m.selfReportedLevel !== null && m.selfReportedLevel >= 3
        ? `คุณประเมินตนเองไว้ที่ระดับ ${m.selfReportedLevel} แต่ยังไม่มีผลงานแนบ — ฝึกแล้วแนบหลักฐานเพื่อยืนยันระดับ 3 ขึ้นไป`
        : m.level !== null
          ? `ผ่านการตรวจความรู้แล้ว (ระดับ ${m.level}) — ขั้นต่อไปคือฝึกนำไปใช้จริงพร้อมแนบผลงาน`
          : "เรียนจบแล้ว แต่ยังไม่มีหลักฐานว่านำไปใช้ได้ — การอ่านจบยังไม่นับเป็นความเชี่ยวชาญ";
    applies.set(lesson.id, { lessonId: lesson.id, kind: "apply", activity, reason: `${because}${goalNote(lesson.id)}`, href, goal: goalOf(lesson.id) });
  }

  const ordered = (m: Map<string, PracticeSuggestion>) => [...m.keys()].sort(byPriority).map((id) => m.get(id)!);
  return [...ordered(retries), ...ordered(applies)].slice(0, limit);
}
