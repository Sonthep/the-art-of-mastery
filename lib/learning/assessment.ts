/**
 * Assessment scoring. Transparent and deterministic:
 *  - Items with an `answerKey` are auto-checked by normalised exact match (objective).
 *  - Items without one are open-ended: they are never auto-graded; the learner
 *    self-assesses against the rubric (self_reported, or linked when an artifact is attached).
 *  - No hidden or AI grading anywhere.
 */
import type { AssessmentSpec } from "./contract";
import type { EvidenceClass } from "./state";

export function normaliseAnswer(s: string): string {
  return s.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
}

export interface ItemResult {
  itemKey: string;
  objective: boolean;
  correct: boolean | null;
}

export interface AttemptScore {
  items: ItemResult[];
  objectiveTotal: number;
  objectiveCorrect: number;
  /** True only when there is at least one objective item and all are correct. */
  objectivePassed: boolean | null;
}

export function scoreObjective(assessment: AssessmentSpec, responses: Record<string, string>): AttemptScore {
  const items = assessment.items.map((it): ItemResult => {
    if (it.answerKey === null) return { itemKey: it.itemKey, objective: false, correct: null };
    const given = responses[it.itemKey];
    const correct = typeof given === "string" && normaliseAnswer(given) === normaliseAnswer(it.answerKey);
    return { itemKey: it.itemKey, objective: true, correct };
  });
  const objective = items.filter((i) => i.objective);
  const correct = objective.filter((i) => i.correct).length;
  return {
    items,
    objectiveTotal: objective.length,
    objectiveCorrect: correct,
    objectivePassed: objective.length === 0 ? null : correct === objective.length,
  };
}

export interface EvidenceDecision {
  evidenceClass: EvidenceClass;
  level: number | null;
  passed: boolean | null;
  /** Diagnostic attempts that pass grant a readiness override for the lesson. */
  grantsDiagnosticPass: boolean;
  explanation: string;
}

/**
 * Decide what an attempt proves.
 * @param selfLevel rubric level the learner claims to meet (0–6), or null
 * @param linkedArtifact true when the learner attached an existing submission/portfolio/journal record
 * @param confirmedRequiredCriteria readiness criterion keys the learner confirmed (diagnostic only)
 */
export function decideEvidence(
  assessment: AssessmentSpec,
  score: AttemptScore,
  selfLevel: number | null,
  linkedArtifact: boolean,
  confirmedRequiredCriteria: string[],
): EvidenceDecision {
  if (assessment.kind === "diagnostic") {
    const required = assessment.readinessCriteria.filter((c) => c.required).map((c) => c.criterionKey);
    const allConfirmed = required.every((k) => confirmedRequiredCriteria.includes(k));
    const objectiveOk = score.objectivePassed !== false;
    const pass = allConfirmed && objectiveOk;
    return {
      evidenceClass: score.objectiveTotal > 0 ? "objective" : "self_reported",
      level: null,
      passed: pass,
      grantsDiagnosticPass: pass,
      explanation: pass
        ? score.objectiveTotal > 0
          ? `ตอบข้อที่ตรวจได้ถูกครบ ${score.objectiveCorrect}/${score.objectiveTotal} และยืนยันเกณฑ์ความพร้อมครบ`
          : "ยืนยันเกณฑ์ความพร้อมที่จำเป็นครบ (ประเมินตนเอง — ไม่ใช่ผลที่ระบบตรวจ)"
        : !objectiveOk
          ? `ตอบข้อที่ตรวจได้ถูก ${score.objectiveCorrect}/${score.objectiveTotal} — แนะนำให้ทบทวนพื้นฐานก่อน`
          : "ยังยืนยันเกณฑ์ความพร้อมที่จำเป็นไม่ครบ",
    };
  }
  const maxRubric = Math.max(0, ...assessment.rubric.map((r) => r.masteryLevel));
  const claimed = selfLevel === null ? null : Math.min(Math.max(selfLevel, 0), maxRubric);
  if (score.objectiveTotal > 0 && (claimed === null || claimed <= 2)) {
    const objectiveLevels = assessment.rubric.map((r) => r.masteryLevel).filter((l) => l <= 2);
    const level = score.objectivePassed ? Math.max(1, ...objectiveLevels) : null;
    return {
      evidenceClass: "objective",
      level,
      passed: score.objectivePassed,
      grantsDiagnosticPass: false,
      explanation: `ตรวจอัตโนมัติ ${score.objectiveCorrect}/${score.objectiveTotal} ข้อ${score.objectivePassed ? ` — รองรับระดับ ${level}` : " — ยังไม่ผ่าน"}`,
    };
  }
  if (claimed === null)
    return { evidenceClass: "self_reported", level: null, passed: null, grantsDiagnosticPass: false, explanation: "บันทึกคำตอบแล้ว ยังไม่ได้ประเมินระดับ" };
  // Level ≥ 3 claims need an attached artifact; otherwise they remain self-reported.
  const evidenceClass: EvidenceClass = linkedArtifact ? "linked" : "self_reported";
  return {
    evidenceClass,
    level: claimed,
    passed: true,
    grantsDiagnosticPass: false,
    explanation:
      evidenceClass === "linked"
        ? `ประเมินตนเองที่ระดับ ${claimed} พร้อมแนบหลักฐานการฝึก`
        : `ประเมินตนเองที่ระดับ ${claimed} (ยังไม่มีหลักฐานแนบ — แสดงแยกจากระดับที่มีหลักฐาน)`,
  };
}
