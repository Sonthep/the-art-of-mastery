import { describe, expect, it } from "vitest";
import { importHandoff } from "@/lib/learning/import";
import { buildLessonGraph, neighbourhood, prerequisiteChain, type GraphLesson } from "@/lib/learning/graph";
import { masteryOf, readinessOf, type LearnerState, type Progress } from "@/lib/learning/state";
import { foundationGaps, readyToLearn, recommend, type RecommendationInput } from "@/lib/learning/recommend";
import { decideEvidence, scoreObjective } from "@/lib/learning/assessment";
import { emptyLearning } from "@/lib/learning/contract";
import { FX_LESSONS, fresh, fxTarget } from "./fixtures/learning-fixture";

const learning = importHandoff(fresh(), fxTarget()).learning;
const lessons: Record<string, GraphLesson> = Object.fromEntries(
  Object.entries(FX_LESSONS).map(([id, l], i) => [
    id,
    { id, disciplineId: l.disciplineId, prerequisites: [], relatedLessons: [], level: 1, estimatedMinutes: 20 + i * 10, order: i, readable: true },
  ]),
);
const graph = buildLessonGraph(lessons, learning);
const state = (progress: Record<string, Progress> = {}, extra: Partial<LearnerState> = {}): LearnerState => ({
  progress: new Map(Object.entries(progress)),
  evidence: [],
  overrides: [],
  ...extra,
});
const titles = Object.fromEntries(Object.keys(FX_LESSONS).map((id) => [id, id]));
const input = (over: Partial<RecommendationInput> = {}): RecommendationInput => ({
  graph,
  state: state(),
  titles,
  inProgressOrder: [],
  dueReviewLessons: [],
  goals: { lessonIds: [], disciplineIds: [], interestDisciplineIds: [] },
  activePath: null,
  availableMinutes: null,
  ...over,
});

describe("readiness (separate from progress and mastery)", () => {
  it("is not_assessed for unaudited lessons without enforced prerequisites — unknown never implies readiness or failure", () => {
    expect(readinessOf(graph, state(), "fx.unaudited").readiness).toBe("not_assessed");
  });

  it("is ready_to_learn for audited lessons with no required foundations", () => {
    expect(readinessOf(graph, state(), "fx.logic").readiness).toBe("ready_to_learn");
  });

  it("is foundation_needed when no required foundation is met, and lists reasons", () => {
    const r = readinessOf(graph, state(), "fx.critical");
    expect(r.readiness).toBe("foundation_needed");
    expect(r.prerequisites).toEqual([{ lessonId: "fx.logic", reason: "fixture: fx.critical uses fx.logic", satisfied: false, satisfiedBy: null }]);
  });

  it("ignores needs_review required edges and recommended prerequisites for locking", () => {
    // fx.decide has reviewed fx.critical and needs_review fx.meta
    const r = readinessOf(graph, state({ "fx.critical": "completed" }), "fx.decide");
    expect(r.readiness).toBe("ready_to_learn");
    expect(r.prerequisites.map((p) => p.lessonId)).toEqual(["fx.critical"]);
  });

  it("is partially_ready when some foundations are met", () => {
    const g = buildLessonGraph(lessons, {
      ...learning,
      relationships: [
        ...learning.relationships,
        { ...learning.relationships[0]!, sourceLessonId: "fx.recall", targetLessonId: "fx.critical" },
      ],
    });
    expect(readinessOf(g, state({ "fx.logic": "completed" }), "fx.critical").readiness).toBe("partially_ready");
  });

  it("accepts evidence (level ≥ 2) or a diagnostic pass instead of re-reading the foundation", () => {
    const viaEvidence = state({}, {
      evidence: [{ lessonId: "fx.logic", assessmentKey: null, kind: "understanding", evidenceClass: "objective", level: 2, passed: true, createdAt: "t" }],
    });
    expect(readinessOf(graph, viaEvidence, "fx.critical").prerequisites[0]!.satisfiedBy).toBe("evidence");
    const viaBypass = state({}, { overrides: [{ lessonId: "fx.critical", kind: "diagnostic_pass", createdAt: "t" }] });
    const r = readinessOf(graph, viaBypass, "fx.critical");
    expect(r.readiness).toBe("ready_to_learn");
    expect(r.bypassed).toBe("diagnostic_pass");
  });

  it("does not count self-reported mastery as a satisfied foundation", () => {
    const s = state({}, {
      evidence: [{ lessonId: "fx.logic", assessmentKey: null, kind: "reflection", evidenceClass: "self_reported", level: 5, passed: true, createdAt: "t" }],
    });
    expect(readinessOf(graph, s, "fx.critical").readiness).toBe("foundation_needed");
  });

  it("treats content frontmatter prerequisites as guidance only", () => {
    const g = buildLessonGraph({ ...lessons, "fx.meta": { ...lessons["fx.meta"]!, prerequisites: ["fx.recall"] } }, emptyLearning());
    expect(readinessOf(g, state(), "fx.meta").readiness).toBe("not_assessed");
    expect(g.edges.find((e) => e.target === "fx.meta")).toMatchObject({ type: "recommended_prerequisite", origin: "content", enforced: false });
  });
});

describe("mastery", () => {
  it("never derives mastery from reading completion", () => {
    expect(masteryOf(state({ "fx.logic": "completed" }), "fx.logic").level).toBeNull();
  });

  it("keeps self-reported levels separate and caps objective evidence at understanding", () => {
    const s = state({}, {
      evidence: [
        { lessonId: "fx.logic", assessmentKey: "a", kind: "understanding", evidenceClass: "objective", level: 6, passed: true, createdAt: "t" },
        { lessonId: "fx.logic", assessmentKey: "b", kind: "reflection", evidenceClass: "self_reported", level: 5, passed: true, createdAt: "t" },
        { lessonId: "fx.logic", assessmentKey: "c", kind: "practice", evidenceClass: "linked", level: 3, passed: false, createdAt: "t" },
      ],
    });
    expect(masteryOf(s, "fx.logic")).toEqual({ level: 2, selfReportedLevel: 5, basis: "objective", evidenceCount: 3 });
  });
});

describe("assessment scoring", () => {
  const [diagnostic, understanding] = learning.assessments;

  it("auto-checks only items with answer keys, by normalised match", () => {
    const s = scoreObjective(understanding!, { q1: "  premise" });
    expect(s).toMatchObject({ objectiveTotal: 1, objectiveCorrect: 1, objectivePassed: true });
    expect(scoreObjective(diagnostic!, { q1: "4", q2: "anything" }).items[1]).toEqual({ itemKey: "q2", objective: false, correct: null });
  });

  it("grants a diagnostic pass only with correct objective answers and all required criteria confirmed", () => {
    const ok = scoreObjective(diagnostic!, { q1: "4" });
    expect(decideEvidence(diagnostic!, ok, null, false, ["r1"]).grantsDiagnosticPass).toBe(true);
    expect(decideEvidence(diagnostic!, ok, null, false, []).grantsDiagnosticPass).toBe(false);
    expect(decideEvidence(diagnostic!, scoreObjective(diagnostic!, { q1: "5" }), null, false, ["r1"]).grantsDiagnosticPass).toBe(false);
  });

  it("supports at most understanding from objective checks; higher claims need an attached artifact", () => {
    const s = scoreObjective(understanding!, { q1: "premise" });
    expect(decideEvidence(understanding!, s, null, false, [])).toMatchObject({ evidenceClass: "objective", level: 2, passed: true });
    expect(decideEvidence(understanding!, s, 3, false, [])).toMatchObject({ evidenceClass: "self_reported", level: 3 });
    expect(decideEvidence(understanding!, s, 3, true, [])).toMatchObject({ evidenceClass: "linked", level: 3 });
    expect(decideEvidence(understanding!, s, 6, true, []).level).toBe(3); // capped at the rubric's highest level
  });
});

describe("recommendations", () => {
  it("are repeatable and every item has a reason and a link", () => {
    const a = recommend(input({ goals: { lessonIds: ["fx.decide"], disciplineIds: [], interestDisciplineIds: ["fx-learning"] } }));
    const b = recommend(input({ goals: { lessonIds: ["fx.decide"], disciplineIds: [], interestDisciplineIds: ["fx-learning"] } }));
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(0);
    for (const r of a) {
      expect(r.reason.length).toBeGreaterThan(10);
      expect(r.href).toMatch(/^\//);
    }
  });

  it("recommends the deepest unmet foundation of a goal first, with the reason", () => {
    const [first] = recommend(input({ goals: { lessonIds: ["fx.decide"], disciplineIds: [], interestDisciplineIds: [] } }));
    expect(first).toMatchObject({ lessonId: "fx.logic", kind: "prerequisite" });
    expect(first!.reason).toContain("fx.decide");
  });

  it("re-plans when foundations are completed, a diagnostic passes or the goal changes", () => {
    const goals = { lessonIds: ["fx.decide"], disciplineIds: [], interestDisciplineIds: [] };
    expect(recommend(input({ goals, state: state({ "fx.logic": "completed" }) }))[0]!.lessonId).toBe("fx.critical");
    expect(recommend(input({ goals, state: state({ "fx.logic": "completed", "fx.critical": "completed" }) }))[0]).toMatchObject({ lessonId: "fx.decide", kind: "goal" });
    const bypass = state({}, { overrides: [{ lessonId: "fx.critical", kind: "prior_experience", createdAt: "t" }] });
    expect(recommend(input({ goals, state: bypass }))[0]).toMatchObject({ lessonId: "fx.decide", kind: "goal" });
    expect(recommend(input({ goals: { ...goals, lessonIds: ["fx.recall"] } }))[0]).toMatchObject({ lessonId: "fx.recall", kind: "goal" });
  });

  it("puts due reviews and in-progress lessons first and never re-recommends completed lessons", () => {
    const recs = recommend(
      input({
        state: state({ "fx.logic": "completed", "fx.recall": "in_progress" }),
        inProgressOrder: ["fx.recall"],
        dueReviewLessons: ["fx.logic"],
        goals: { lessonIds: ["fx.logic"], disciplineIds: [], interestDisciplineIds: [] },
      }),
    );
    expect(recs.map((r) => r.kind).slice(0, 2)).toEqual(["review", "continue"]);
    expect(recs.filter((r) => r.lessonId === "fx.logic" && r.kind !== "review")).toEqual([]);
  });

  it("suggests continuations of completed lessons", () => {
    const recs = recommend(input({ state: state({ "fx.logic": "completed", "fx.critical": "completed" }) }));
    expect(recs.find((r) => r.kind === "continuation")?.lessonId).toBe("fx.decide");
  });

  it("uses available time only as a tie-break", () => {
    // fx.recall comes first in curriculum order but takes 90 min; fx.meta takes 60.
    const g = buildLessonGraph({ ...lessons, "fx.recall": { ...lessons["fx.recall"]!, estimatedMinutes: 90 } }, learning);
    const goals = { lessonIds: [], disciplineIds: [], interestDisciplineIds: ["fx-learning"] };
    const short = recommend(input({ graph: g, goals, availableMinutes: 65 }));
    expect(short[0]).toMatchObject({ lessonId: "fx.meta" });
    expect(short[0]!.reason).toContain("เหมาะกับเวลา");
    // Without a time budget, curriculum order wins; nothing is filtered out.
    expect(recommend(input({ graph: g, goals }))[0]).toMatchObject({ lessonId: "fx.recall" });
  });

  it("returns an empty list (not an error) when nothing is eligible", () => {
    const done = Object.fromEntries(Object.keys(FX_LESSONS).map((id) => [id, "completed" as const]));
    expect(recommend(input({ state: state(done), goals: { lessonIds: ["fx.decide"], disciplineIds: [], interestDisciplineIds: ["fx-learning"] } }))).toEqual([]);
  });

  it("falls back to one available starting lesson per discipline for a new learner (previous dashboard behaviour)", () => {
    const recs = recommend(input());
    expect(recs.every((r) => r.kind === "available")).toBe(true);
    expect(recs.map((r) => r.lessonId)).toEqual(["fx.logic", "fx.recall"]); // fx.decide needs fx.critical first
    // fx.critical (foundation needed) is never offered as a starting point
    expect(recs.some((r) => r.lessonId === "fx.critical")).toBe(false);
  });

  it("reports foundation gaps and ready lessons", () => {
    expect(foundationGaps(graph, state(), ["fx.decide"])).toEqual([{ lessonId: "fx.critical", blocks: ["fx.decide"], reason: "fixture: fx.decide uses fx.critical" }]);
    expect(readyToLearn(graph, state({ "fx.logic": "completed" }))).toEqual(["fx.critical"]);
  });
});

describe("graph traversal", () => {
  it("orders the prerequisite chain foundations-first and bounds neighbourhoods", () => {
    expect(prerequisiteChain(graph, "fx.decide")).toEqual(["fx.logic", "fx.critical"]);
    const n = neighbourhood(graph, "fx.logic", 1);
    expect(n.nodes.sort()).toEqual(["fx.critical", "fx.logic"]);
  });
});

describe("knowledge graph queries", () => {
  it("filters nodes by type, edge type, discipline and text, and resolves node detail", async () => {
    const { filterNodes, nodeDetail } = await import("@/lib/learning/knowledge");
    const lessonDiscipline = Object.fromEntries(Object.entries(FX_LESSONS).map(([id, l]) => [id, l.disciplineId]));
    expect(filterNodes(learning, { nodeType: "lesson", lessonDiscipline }).map((n) => n.nodeKey)).toEqual(["n.logic"]);
    expect(filterNodes(learning, { edgeType: "supports", lessonDiscipline })).toHaveLength(2);
    expect(filterNodes(learning, { edgeType: "requires", lessonDiscipline })).toHaveLength(0);
    expect(filterNodes(learning, { disciplineId: "fx-thinking", lessonDiscipline }).map((n) => n.nodeKey)).toEqual(["n.logic"]);
    expect(filterNodes(learning, { q: "THINK", lessonDiscipline }).map((n) => n.nodeKey)).toEqual(["n.thinking"]);
    const d = nodeDetail(learning, "n.thinking")!;
    expect(d.connected).toEqual([{ key: "n.logic", label: "Logic", type: "supports", reason: "fixture" }]);
    expect(nodeDetail(learning, "missing")).toBeNull();
  });
});

describe("policy: mastery scales and prior experience", () => {
  it("prior experience and diagnostic passes affect readiness only, never mastery", () => {
    const s = state({}, {
      overrides: [
        { lessonId: "fx.logic", kind: "prior_experience", createdAt: "t" },
        { lessonId: "fx.critical", kind: "diagnostic_pass", createdAt: "t" },
      ],
    });
    expect(readinessOf(graph, s, "fx.critical").prerequisites[0]!.satisfiedBy).toBe("prior_experience");
    expect(masteryOf(s, "fx.logic")).toEqual({ level: null, selfReportedLevel: null, basis: null, evidenceCount: 0 });
    expect(masteryOf(s, "fx.critical").level).toBeNull();
  });

  it("a passed diagnostic records no mastery level", () => {
    const diagnostic = learning.assessments.find((a) => a.kind === "diagnostic")!;
    const d = decideEvidence(diagnostic, scoreObjective(diagnostic, { q1: "4" }), 6, true, ["r1"]);
    expect(d.grantsDiagnosticPass).toBe(true);
    expect(d.level).toBeNull();
  });
});
