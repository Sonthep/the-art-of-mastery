/**
 * Cross-disciplinary integration exercises (curriculum handoff `integration-exercises.json`).
 *
 * An exercise is done in the app's existing modules (Portfolio, Journal, Training, Review,
 * Planner): this module adds no parallel activity system. The learner then records evidence
 * against every lesson the exercise draws on. Pure functions only; storage is in
 * `learning_evidence` with kind "integration" and the exercise key as assessment key.
 */
import type { IntegrationExercise } from "./contract";
import { masteryOf, progressOf, type EvidenceClass, type LearnerState } from "./state";

export const INTEGRATION_KIND = "integration";

/** Levels a learner may claim from an integration exercise (Application → Mastery). */
export const INTEGRATION_LEVELS = [3, 4, 5, 6] as const;
export const DEFAULT_INTEGRATION_LEVEL = 5;

/**
 * Splits numbered instructions ("1) … 2) …") into steps. Text without at least two
 * numbered steps is returned whole, so nothing is dropped or reworded.
 */
export function instructionSteps(text: string): string[] {
  const trimmed = text.trim();
  const parts = trimmed.split(/\s+(?=\d{1,2}\)\s)/).map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2 || !/^\d{1,2}\)\s/.test(parts[0]!)) return [trimmed];
  return parts.map((p) => p.replace(/^\d{1,2}\)\s*/, ""));
}

export interface IntegrationDecision {
  evidenceClass: EvidenceClass;
  /** Level recorded on each lesson of the exercise; null when the submission supports none. */
  level: number | null;
  passed: boolean;
  explanation: string;
}

/**
 * A level is recorded only when every assessment criterion is confirmed. With an attached
 * artifact the evidence is "linked"; without one it stays "self_reported" and is shown
 * apart from evidence-backed levels (same policy as lesson assessments).
 */
export function decideIntegrationEvidence(
  criteriaTotal: number,
  criteriaConfirmed: number,
  claimedLevel: number | null,
  linkedArtifact: boolean,
): IntegrationDecision {
  const evidenceClass: EvidenceClass = linkedArtifact ? "linked" : "self_reported";
  const confirmed = Math.max(0, Math.min(criteriaConfirmed, criteriaTotal));
  const allMet = criteriaTotal > 0 && confirmed === criteriaTotal;
  if (!allMet) {
    return {
      evidenceClass,
      level: null,
      passed: false,
      explanation: `ยืนยันเกณฑ์ได้ ${confirmed}/${criteriaTotal} ข้อ — บันทึกเป็นความคืบหน้า ยังไม่นับเป็นระดับความเชี่ยวชาญ`,
    };
  }
  if (claimedLevel === null) {
    return { evidenceClass, level: null, passed: true, explanation: `ครบเกณฑ์ ${criteriaTotal}/${criteriaTotal} ข้อ (ไม่ได้ระบุระดับ)` };
  }
  const level = Math.min(Math.max(claimedLevel, INTEGRATION_LEVELS[0]), INTEGRATION_LEVELS[INTEGRATION_LEVELS.length - 1]);
  return {
    evidenceClass,
    level,
    passed: true,
    explanation: linkedArtifact
      ? `ครบเกณฑ์ ${criteriaTotal}/${criteriaTotal} ข้อ ประเมินตนเองที่ระดับ ${level} พร้อมแนบผลงาน`
      : `ครบเกณฑ์ ${criteriaTotal}/${criteriaTotal} ข้อ ประเมินตนเองที่ระดับ ${level} (ไม่มีผลงานแนบ — แสดงแยกจากระดับที่มีหลักฐาน)`,
  };
}

export interface ExerciseStatus {
  /** Lessons of the exercise that exist in the app. */
  lessonIds: string[];
  /** Completed, or with evidence of at least Understanding (level 2). */
  preparedLessonIds: string[];
  submissions: number;
  /** Best level recorded from this exercise with an attached artifact. */
  bestLinkedLevel: number | null;
  /** Best level recorded from this exercise without an artifact. */
  bestSelfReportedLevel: number | null;
}

/** Preparation and evidence summary for one exercise. Guidance only: nothing is locked. */
export function exerciseStatus(exercise: Pick<IntegrationExercise, "exerciseKey" | "lessonIds">, state: LearnerState, lessonExists: (id: string) => boolean): ExerciseStatus {
  const lessonIds = exercise.lessonIds.filter(lessonExists);
  const preparedLessonIds = lessonIds.filter((id) => {
    if (progressOf(state, id) === "completed") return true;
    const m = masteryOf(state, id).level;
    return m !== null && m >= 2;
  });
  const own = state.evidence.filter((e) => e.kind === INTEGRATION_KIND && e.assessmentKey === exercise.exerciseKey);
  const best = (cls: EvidenceClass) =>
    own.reduce<number | null>((acc, e) => (e.evidenceClass === cls && e.passed !== false && e.level !== null && (acc === null || e.level > acc) ? e.level : acc), null);
  return {
    lessonIds,
    preparedLessonIds,
    submissions: new Set(own.map((e) => e.createdAt)).size,
    bestLinkedLevel: best("linked"),
    bestSelfReportedLevel: best("self_reported"),
  };
}

/** Exercises that draw on a lesson, in handoff order. */
export function exercisesForLesson<T extends Pick<IntegrationExercise, "lessonIds">>(exercises: T[], lessonId: string): T[] {
  return exercises.filter((e) => e.lessonIds.includes(lessonId));
}
