/**
 * Learner state: readiness, progress and mastery are three separate dimensions
 * (shared contract). Pure functions over plain data loaded from D1.
 *
 * - progress  = reading/working state from `lesson_progress` (not_started | in_progress | completed)
 * - readiness = whether enforced foundations are satisfied (not_assessed | foundation_needed | partially_ready | ready_to_learn)
 * - mastery   = 0–6 from assessment evidence only; never from reading completion or time spent
 */
import type { LessonGraph } from "./graph";
import { enforcedPrerequisites } from "./graph";

export const READINESS = ["not_assessed", "foundation_needed", "partially_ready", "ready_to_learn"] as const;
export type Readiness = (typeof READINESS)[number];
export type Progress = "not_started" | "in_progress" | "completed";

/**
 * Evidence classes, kept apart in storage and display:
 *  - objective:      auto-checked against an answer key from the curriculum handoff
 *  - linked:         self-assessed, but tied to a concrete artifact (exercise submission, portfolio, journal, session)
 *  - self_reported:  self-assessment only
 * There is no "verified by expert" class: the app has no reviewer workflow, so it never claims one.
 */
export const EVIDENCE_CLASSES = ["objective", "linked", "self_reported"] as const;
export type EvidenceClass = (typeof EVIDENCE_CLASSES)[number];

export interface EvidenceRecord {
  lessonId: string;
  assessmentKey: string | null;
  kind: string;
  evidenceClass: EvidenceClass;
  /** Mastery level (0–6) this evidence supports; null when it supports none (e.g. a failed check). */
  level: number | null;
  passed: boolean | null;
  createdAt: string;
}

/** Explicit learner decisions that satisfy a foundation without studying it again. */
export type OverrideKind = "diagnostic_pass" | "prior_experience";
export interface ReadinessOverride {
  lessonId: string;
  kind: OverrideKind;
  createdAt: string;
}

export interface LearnerState {
  progress: Map<string, Progress>;
  evidence: EvidenceRecord[];
  overrides: ReadinessOverride[];
}

export function progressOf(state: LearnerState, lessonId: string): Progress {
  return state.progress.get(lessonId) ?? "not_started";
}

export interface MasteryState {
  /** Highest level supported by objective or linked evidence; null = no evidence (unknown, not "0"). */
  level: number | null;
  /** Highest self-reported level, shown separately. */
  selfReportedLevel: number | null;
  basis: EvidenceClass | null;
  evidenceCount: number;
}

/** Levels ≥ 3 need practical evidence (objective or linked); self-report alone caps at what it claims, displayed separately. */
export function masteryOf(state: LearnerState, lessonId: string): MasteryState {
  let level: number | null = null;
  let basis: EvidenceClass | null = null;
  let selfReportedLevel: number | null = null;
  let count = 0;
  for (const e of state.evidence) {
    if (e.lessonId !== lessonId) continue;
    count++;
    if (e.level === null || e.passed === false) continue;
    if (e.evidenceClass === "self_reported") {
      selfReportedLevel = Math.max(selfReportedLevel ?? 0, e.level);
      continue;
    }
    // Objective checks verify recall/understanding, not application: cap them at level 2.
    const capped = e.evidenceClass === "objective" ? Math.min(e.level, 2) : e.level;
    if (level === null || capped > level) {
      level = capped;
      basis = e.evidenceClass;
    }
  }
  return { level, selfReportedLevel, basis, evidenceCount: count };
}

export interface PrerequisiteStatus {
  lessonId: string;
  reason: string;
  satisfied: boolean;
  satisfiedBy: "completed" | "evidence" | OverrideKind | null;
}

export interface ReadinessResult {
  readiness: Readiness;
  /** Why the result is what it is, in plain Thai, for display. */
  explanation: string;
  prerequisites: PrerequisiteStatus[];
  bypassed: OverrideKind | null;
}

function foundationSatisfied(state: LearnerState, lessonId: string): PrerequisiteStatus["satisfiedBy"] {
  if (progressOf(state, lessonId) === "completed") return "completed";
  const m = masteryOf(state, lessonId);
  if (m.level !== null && m.level >= 2) return "evidence";
  const o = state.overrides.find((x) => x.lessonId === lessonId);
  return o ? o.kind : null;
}

export function readinessOf(graph: LessonGraph, state: LearnerState, lessonId: string): ReadinessResult {
  const pres = enforcedPrerequisites(graph, lessonId);
  const prerequisites: PrerequisiteStatus[] = pres.map((e) => {
    const by = foundationSatisfied(state, e.source);
    return { lessonId: e.source, reason: e.reason, satisfied: by !== null, satisfiedBy: by };
  });
  const own = state.overrides.find((x) => x.lessonId === lessonId);
  if (own) {
    return {
      readiness: "ready_to_learn",
      explanation: own.kind === "diagnostic_pass" ? "ผ่านการประเมินความพร้อมของบทนี้แล้ว" : "คุณยืนยันว่ามีประสบการณ์พื้นฐานของบทนี้แล้ว",
      prerequisites,
      bypassed: own.kind,
    };
  }
  if (pres.length === 0) {
    if (graph.audited.has(lessonId))
      return { readiness: "ready_to_learn", explanation: "ไม่มีพื้นฐานบังคับที่ตรวจยืนยันแล้วสำหรับบทนี้", prerequisites, bypassed: null };
    return {
      readiness: "not_assessed",
      explanation: "ยังไม่มีข้อมูลพื้นฐานบังคับที่ตรวจยืนยันแล้ว — เรียนได้ตามสะดวก",
      prerequisites,
      bypassed: null,
    };
  }
  const met = prerequisites.filter((p) => p.satisfied).length;
  if (met === prerequisites.length)
    return { readiness: "ready_to_learn", explanation: "พื้นฐานบังคับครบแล้ว", prerequisites, bypassed: null };
  if (met === 0)
    return {
      readiness: "foundation_needed",
      explanation: `ควรมีพื้นฐาน ${prerequisites.length} เรื่องก่อน — หรือทำแบบประเมินความพร้อมเพื่อข้าม`,
      prerequisites,
      bypassed: null,
    };
  return {
    readiness: "partially_ready",
    explanation: `พื้นฐานครบ ${met} จาก ${prerequisites.length} เรื่อง`,
    prerequisites,
    bypassed: null,
  };
}

export const READINESS_LABELS: Record<Readiness, string> = {
  not_assessed: "ยังไม่ได้ประเมิน · Not Assessed",
  foundation_needed: "ควรศึกษาพื้นฐานเพิ่ม · Foundation Needed",
  partially_ready: "พร้อมบางส่วน · Partially Ready",
  ready_to_learn: "พร้อมเรียน · Ready to Learn",
};

export const LESSON_MASTERY_LEVELS = [
  { level: 0, label: "Unfamiliar", labelTh: "ยังไม่คุ้นเคย" },
  { level: 1, label: "Recognition", labelTh: "จดจำได้" },
  { level: 2, label: "Understanding", labelTh: "เข้าใจ" },
  { level: 3, label: "Application", labelTh: "ประยุกต์ใช้" },
  { level: 4, label: "Analysis", labelTh: "วิเคราะห์" },
  { level: 5, label: "Integration", labelTh: "บูรณาการ" },
  { level: 6, label: "Mastery", labelTh: "เชี่ยวชาญ" },
] as const;

export function lessonMasteryLabel(level: number | null): string {
  if (level === null) return "ยังไม่มีหลักฐาน · No evidence";
  const m = LESSON_MASTERY_LEVELS[level];
  return m ? `${m.level} — ${m.labelTh} · ${m.label}` : `Level ${level}`;
}
