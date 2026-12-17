import { describe, expect, it } from "vitest";
import { importHandoff } from "@/lib/learning/import";
import { buildLessonGraph } from "@/lib/learning/graph";
import { emptyCore, learningAssetPath, splitForRuntime } from "@/lib/learning/split";
import { emptyLearning } from "@/lib/learning/contract";
import { fresh, fxTarget } from "./fixtures/learning-fixture";

const learning = importHandoff(fresh(), fxTarget()).learning;

describe("runtime split (Worker core vs static assets)", () => {
  const { core, assets } = splitForRuntime(learning);

  it("keeps bulky data out of the Worker core", () => {
    const json = JSON.stringify(core);
    expect(json).not.toContain("fixture objective"); // lesson metadata text
    expect(json).not.toContain("can spot a premise"); // assessment text
    expect(core.relationships.every((r) => r.evidence.length === 0)).toBe(true);
    expect(core.knowledgeCounts).toEqual({ nodes: 2, edges: 1 });
  });

  it("indexes assessments and lesson facts so they resolve without loading assets", () => {
    expect(core.assessmentIndex["fx.critical.diagnostic"]).toEqual({ lessonId: "fx.critical", kind: "diagnostic" });
    expect(core.lessonIndex["fx.logic"]).toEqual({ difficulty: "beginner", estimatedStudyMinutes: 30 });
    expect(core.audited.sort()).toEqual(["fx.critical", "fx.decide", "fx.logic", "fx.recall"]);
  });

  it("writes every bulky record to exactly one asset, losslessly", () => {
    expect(assets[learningAssetPath.lessonMeta("fx.logic")]).toEqual(learning.lessons["fx.logic"]);
    expect(assets[learningAssetPath.assessments("fx.critical")]).toEqual(learning.assessments);
    expect(assets[learningAssetPath.knowledge]).toEqual({ nodes: learning.nodes, edges: learning.edges });
    expect(Object.keys(assets).every((p) => /^learning\/[a-z0-9./-]+\.json$/.test(p))).toBe(true);
  });

  it("gives the same lesson graph from the core as from the full data", () => {
    const lessons = { "fx.logic": { id: "fx.logic", disciplineId: "x", prerequisites: [], relatedLessons: [], level: 1, estimatedMinutes: 1, order: 0, readable: true } };
    const a = buildLessonGraph(lessons, learning);
    const b = buildLessonGraph(lessons, core);
    expect([...b.audited].sort()).toEqual([...a.audited].sort());
    expect(b.edges.map((e) => [e.source, e.target, e.type, e.enforced])).toEqual(a.edges.map((e) => [e.source, e.target, e.type, e.enforced]));
  });

  it("produces an empty core when no handoff exists", () => {
    expect(emptyCore()).toEqual(splitForRuntime(emptyLearning()).core);
    expect(emptyCore().status).toBe("unavailable");
  });
});
