/**
 * TEST-ONLY FIXTURE. Synthetic lesson ids ("fx.*") that do not exist in content/,
 * so this data can never be imported into production. Not curriculum.
 */
import type { RawHandoff } from "@/lib/learning/contract";
import type { ImportTarget } from "@/lib/learning/import";

export const FX_LESSONS = {
  "fx.logic": { disciplineId: "fx-thinking" },
  "fx.critical": { disciplineId: "fx-thinking" },
  "fx.decide": { disciplineId: "fx-strategy" },
  "fx.recall": { disciplineId: "fx-learning" },
  "fx.meta": { disciplineId: "fx-learning" },
  "fx.unaudited": { disciplineId: "fx-learning" },
};

export const fxTarget = (over: Partial<ImportTarget> = {}): ImportTarget => ({
  lessons: FX_LESSONS,
  disciplineIds: ["fx-thinking", "fx-strategy", "fx-learning"],
  currentCommit: "abc1234",
  ...over,
});

const inv = (lessonId: string, disciplineId: string, status = "audited") => ({
  lessonId,
  disciplineId,
  title: lessonId,
  sourceRef: `content/fixture/${lessonId}.md`,
  status,
  reason: status === "audited" ? null : "fixture",
});

const meta = (lessonId: string, disciplineId: string) => ({
  lessonId,
  disciplineId,
  title: lessonId,
  sourceRef: `content/fixture/${lessonId}.md`,
  learningObjectives: ["fixture objective"],
  coreConcepts: [],
  knowledgeRequirements: [],
  requiredSkills: [],
  difficulty: "beginner",
  cognitiveComplexity: null,
  estimatedStudyMinutes: 30,
  practicalApplications: [],
  relatedDisciplineIds: [],
  learningOutcomes: [],
  assessmentMethods: [],
  gaps: [],
  evidence: ["fixture §1"],
  reviewStatus: "reviewed",
});

export const rel = (s: string, t: string, type = "required_prerequisite", reviewStatus = "reviewed") => ({
  sourceLessonId: s,
  targetLessonId: t,
  type,
  reason: `fixture: ${t} uses ${s}`,
  evidence: ["fixture §2"],
  reviewStatus,
});

export function fxHandoff(): RawHandoff {
  return {
    root: "fixture",
    files: {
      "manifest.json": {
        schemaVersion: 1,
        sourceCommit: "abc1234",
        sourceScope: "fixture",
        totalDiscovered: 5,
        totalAudited: 4,
        totalUnavailable: 0,
        totalPending: 1,
        status: "pilot",
        batches: ["lessons/pilot.json", "relationships/pilot.json", "assessments/pilot.json"],
      },
      "inventory.json": [
        inv("fx.logic", "fx-thinking"),
        inv("fx.critical", "fx-thinking"),
        inv("fx.decide", "fx-strategy"),
        inv("fx.recall", "fx-learning"),
        inv("fx.meta", "fx-learning", "pending"),
      ],
      "lessons/pilot.json": [meta("fx.logic", "fx-thinking"), meta("fx.critical", "fx-thinking"), meta("fx.decide", "fx-strategy")],
      "relationships/pilot.json": [
        rel("fx.logic", "fx.critical"),
        rel("fx.critical", "fx.decide"),
        rel("fx.recall", "fx.meta", "recommended_prerequisite"),
        rel("fx.critical", "fx.decide", "advanced_continuation"),
        rel("fx.meta", "fx.decide", "required_prerequisite", "needs_review"),
      ],
      "assessments/pilot.json": [
        {
          assessmentKey: "fx.critical.diagnostic",
          lessonId: "fx.critical",
          kind: "diagnostic",
          instructions: "fixture",
          items: [
            { itemKey: "q1", prompt: "2+2?", expectedEvidence: "number", answerKey: "4" },
            { itemKey: "q2", prompt: "explain", expectedEvidence: "text", answerKey: null },
          ],
          rubric: [],
          readinessCriteria: [{ criterionKey: "r1", description: "can spot a premise", required: true, acceptableEvidence: ["self"] }],
          evidenceType: "mixed",
          reviewStatus: "reviewed",
        },
        {
          assessmentKey: "fx.critical.understanding",
          lessonId: "fx.critical",
          kind: "understanding",
          instructions: "fixture",
          items: [{ itemKey: "q1", prompt: "Term?", expectedEvidence: "word", answerKey: " Premise " }],
          rubric: [
            { criterionKey: "c1", description: "recognise", masteryLevel: 1, passCondition: "names it" },
            { criterionKey: "c2", description: "explain", masteryLevel: 2, passCondition: "explains it" },
            { criterionKey: "c3", description: "apply", masteryLevel: 3, passCondition: "applies it" },
          ],
          readinessCriteria: [],
          evidenceType: "objective",
          reviewStatus: "reviewed",
        },
      ],
      "paths.json": [
        {
          pathKey: "fx-core",
          title: "Fixture core",
          description: "fixture",
          kind: "foundation_core",
          steps: [
            { lessonId: "fx.logic", phase: 1, order: 1, reason: "first" },
            { lessonId: "fx.critical", phase: 1, order: 2, reason: "second" },
            { lessonId: "fx.decide", phase: 3, order: 3, reason: "third" },
          ],
        },
      ],
      "knowledge-nodes.json": [
        { nodeKey: "n.thinking", type: "discipline", label: "Thinking", description: "", lessonIds: [], evidence: [], reviewStatus: "reviewed" },
        { nodeKey: "n.logic", type: "lesson", label: "Logic", description: "", lessonIds: ["fx.logic"], evidence: [], reviewStatus: "reviewed" },
      ],
      "knowledge-edges.json": [
        { sourceNodeKey: "n.logic", targetNodeKey: "n.thinking", type: "supports", reason: "fixture", evidence: [], reviewStatus: "reviewed" },
      ],
    },
  };
}

/** Deep clone so tests can mutate a fresh copy. */
export const fresh = (): RawHandoff => structuredClone(fxHandoff());
