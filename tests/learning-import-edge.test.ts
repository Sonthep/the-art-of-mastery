import { describe, expect, it } from "vitest";
import { importHandoff, findCycles } from "@/lib/learning/import";
import { buildLessonGraph, prerequisiteChain, type GraphLesson } from "@/lib/learning/graph";
import { recommend } from "@/lib/learning/recommend";
import { readinessOf } from "@/lib/learning/state";
import type { RawHandoff } from "@/lib/learning/contract";
import { fresh, fxTarget, rel } from "./fixtures/learning-fixture";

const errors = (raw: RawHandoff, target = fxTarget()) => importHandoff(raw, target).issues.filter((i) => i.level === "error");
type Rows = Record<string, unknown>[];

describe("importer edge cases", () => {
  it("rejects a missing inventory, an unparseable file and a non-array batch", () => {
    const a = fresh();
    delete a.files["inventory.json"];
    expect(errors(a).map((e) => e.code)).toContain("missing-file");

    const b = fresh();
    b.files["relationships/pilot.json"] = { __parseError: "Unexpected end of JSON input" };
    expect(errors(b).some((e) => e.code === "schema" && /expected a JSON array/.test(e.message))).toBe(true);
  });

  it("rejects an unsupported schemaVersion and unknown batch files, but accepts listed top-level files", () => {
    const a = fresh();
    (a.files["manifest.json"] as { schemaVersion: number }).schemaVersion = 2;
    expect(importHandoff(a, fxTarget()).ok).toBe(false);

    // Contract: manifest.batches names every file the importer reads, top-level files included.
    const b = fresh();
    (b.files["manifest.json"] as { batches: string[] }).batches.push("paths.json", "inventory.json");
    expect(errors(b)).toEqual([]);

    const c = fresh();
    c.files["extras/notes.json"] = [];
    (c.files["manifest.json"] as { batches: string[] }).batches.push("extras/notes.json");
    expect(errors(c).some((e) => /unknown batch/.test(e.message))).toBe(true);
  });

  it("warns (without rejecting) when structured acceptableEvidence tokens do not resolve", () => {
    const raw = fresh();
    const diag = (raw.files["assessments/pilot.json"] as { kind: string; assessmentKey: string; readinessCriteria: { acceptableEvidence: string[] }[] }[]).find((a) => a.kind === "diagnostic")!;
    diag.readinessCriteria[0]!.acceptableEvidence = ["completed:fx.logic", `diagnostic_pass:${diag.assessmentKey}`, "free text is fine", "completed:fx.nope", "diagnostic_pass:assess.nope"];
    const r = importHandoff(raw, fxTarget());
    expect(r.ok).toBe(true);
    const flagged = r.issues.filter((i) => i.code === "unresolved-evidence-ref").map((i) => i.message);
    expect(flagged).toHaveLength(2);
    expect(flagged.join(" ")).toMatch(/fx\.nope[\s\S]*assess\.nope|assess\.nope[\s\S]*fx\.nope/);
  });

  it("accepts the handoff's difficulty and Bloom vocabulary and rejects anything else", () => {
    const lessonFile = (raw: RawHandoff) => Object.keys(raw.files).find((f) => f.startsWith("lessons/"))!;
    const ok = fresh();
    Object.assign((ok.files[lessonFile(ok)] as Rows)[0]!, { difficulty: "advanced", cognitiveComplexity: "understand_apply" });
    expect(errors(ok)).toEqual([]);
    const single = fresh();
    Object.assign((single.files[lessonFile(single)] as Rows)[0]!, { cognitiveComplexity: "evaluate" });
    expect(errors(single)).toEqual([]);

    for (const bad of [{ difficulty: 3 }, { difficulty: "expert" }, { cognitiveComplexity: "understand-apply" }, { cognitiveComplexity: "apply_memorise" }, { cognitiveComplexity: 2 }]) {
      const raw = fresh();
      Object.assign((raw.files[lessonFile(raw)] as Rows)[0]!, bad);
      expect(errors(raw).some((e) => e.code === "schema"), JSON.stringify(bad)).toBe(true);
    }
  });

  it("accepts an empty but consistent pilot (no relationships yet)", () => {
    const raw = fresh();
    raw.files["relationships/pilot.json"] = [];
    const r = importHandoff(raw, fxTarget());
    expect(r.ok).toBe(true);
    expect(r.learning.relationships).toEqual([]);
  });

  it("rejects ids that differ only by case or whitespace (ids are exact)", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows).push(rel("FX.logic", "fx.recall", "complementary_lesson"), rel("fx.logic ", "fx.meta", "complementary_lesson"));
    expect(errors(raw).filter((e) => e.code === "unknown-lesson")).toHaveLength(2);
  });

  it("rejects prototype-polluting ids without polluting Object.prototype", () => {
    const raw = fresh();
    (raw.files["inventory.json"] as Rows).push({ lessonId: "__proto__", disciplineId: "fx-thinking", title: "x", sourceRef: "x", status: "audited", reason: null });
    (raw.files["relationships/pilot.json"] as Rows).push(rel("constructor", "fx.logic", "complementary_lesson"));
    const r = importHandoff(raw, fxTarget());
    expect(r.ok).toBe(false);
    expect(({} as Record<string, unknown>).lessonId).toBeUndefined();
    expect(r.learning.inventory).toEqual({});
  });

  it("rejects an empty answerKey (would make blank answers 'correct')", () => {
    const raw = fresh();
    (raw.files["assessments/pilot.json"] as { items: { answerKey: string | null }[] }[])[1]!.items[0]!.answerKey = "  ";
    expect(errors(raw).some((e) => /empty answerKey/.test(e.message))).toBe(true);
  });

  it("rejects conflicting duplicate inventory rows", () => {
    const raw = fresh();
    (raw.files["inventory.json"] as Rows).push({ lessonId: "fx.logic", disciplineId: "fx-thinking", title: "x", sourceRef: "x", status: "pending", reason: "dup" });
    expect(errors(raw).map((e) => e.code)).toContain("duplicate");
  });

  it("keeps Thai text intact through import", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows)[0]!.reason = "ต้องเข้าใจโครงสร้างของเหตุผลก่อน — ข้อตั้งและข้อสรุป";
    expect(importHandoff(raw, fxTarget()).learning.relationships[0]!.reason).toBe("ต้องเข้าใจโครงสร้างของเหตุผลก่อน — ข้อตั้งและข้อสรุป");
  });
});

describe("scale and performance (synthetic, test-only)", () => {
  // 435 lessons like the real curriculum, with a dense random-free relationship pattern.
  const N = 435;
  const ids = Array.from({ length: N }, (_, i) => `fx.l${i}`);
  const target = { lessons: Object.fromEntries(ids.map((id, i) => [id, { disciplineId: `fx-d${i % 13}` }])), disciplineIds: Array.from({ length: 13 }, (_, i) => `fx-d${i}`), currentCommit: "abc1234" };
  const relationships = ids.flatMap((id, i) => [
    ...(i > 0 ? [rel(ids[i - 1]!, id)] : []), // a 435-long required chain (worst case depth)
    ...(i > 13 ? [rel(ids[i - 13]!, id, "recommended_prerequisite")] : []),
    ...(i + 1 < N ? [rel(id, ids[i + 1]!, "advanced_continuation")] : []),
    ...(i + 7 < N ? [rel(id, ids[i + 7]!, "complementary_lesson")] : []),
  ]);
  const raw: RawHandoff = {
    root: "scale",
    files: {
      "manifest.json": { schemaVersion: 1, sourceCommit: "abc1234", sourceScope: "scale", totalDiscovered: N, totalAudited: N, totalUnavailable: 0, totalPending: 0, status: "complete", batches: ["relationships/all.json"] },
      "inventory.json": ids.map((id, i) => ({ lessonId: id, disciplineId: `fx-d${i % 13}`, title: id, sourceRef: id, status: "audited", reason: null })),
      "relationships/all.json": relationships,
    },
  };

  it("imports ~1,700 relationships over 435 lessons quickly", () => {
    const t0 = performance.now();
    const r = importHandoff(raw, target);
    const ms = performance.now() - t0;
    expect(r.ok, r.issues.filter((i) => i.level === "error").slice(0, 3).map((i) => i.message).join("\n")).toBe(true);
    expect(r.learning.relationships.length).toBeGreaterThan(1600);
    expect(ms).toBeLessThan(1500);
  });

  it("computes readiness for every lesson and a recommendation list quickly", () => {
    const learning = importHandoff(raw, target).learning;
    const lessons: Record<string, GraphLesson> = Object.fromEntries(
      ids.map((id, i) => [id, { id, disciplineId: `fx-d${i % 13}`, prerequisites: [], relatedLessons: [], level: 1, estimatedMinutes: 30, order: i, readable: true }]),
    );
    const graph = buildLessonGraph(lessons, learning);
    const progress = new Map(ids.slice(0, 200).map((id) => [id, "completed" as const]));
    const state = { progress, evidence: [], overrides: [] };
    const t0 = performance.now();
    for (const id of ids) readinessOf(graph, state, id);
    const recs = recommend({
      graph,
      state,
      titles: {},
      inProgressOrder: [],
      dueReviewLessons: ids.slice(0, 50),
      goals: { lessonIds: [ids[N - 1]!], disciplineIds: [], interestDisciplineIds: Array.from({ length: 13 }, (_, i) => `fx-d${i}`) },
      activePath: { title: "scale", lessonIds: ids },
      availableMinutes: 45,
      limit: 8,
    });
    const ms = performance.now() - t0;
    expect(recs.length).toBe(8);
    expect(prerequisiteChain(graph, ids[N - 1]!)).toHaveLength(N - 1);
    expect(ms).toBeLessThan(1500);
  });

  it("detects cycles in very deep graphs without overflowing the stack", () => {
    const n = 5000;
    const edges = Array.from({ length: n }, (_, i) => ({ source: `n${i}`, target: `n${(i + 1) % n}` }));
    expect(findCycles(edges)).toHaveLength(1);
  });
});
