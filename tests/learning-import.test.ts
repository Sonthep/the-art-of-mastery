import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { importHandoff, findCycles } from "@/lib/learning/import";
import { loadHandoff } from "@/lib/learning/load";
import { fresh, fxTarget, rel } from "./fixtures/learning-fixture";

const codes = (r: ReturnType<typeof importHandoff>) => r.issues.filter((i) => i.level === "error").map((i) => i.code);
type Rows = Record<string, unknown>[];

describe("learning handoff import", () => {
  it("imports a valid bundle with provenance and reconciled counts", () => {
    const r = importHandoff(fresh(), fxTarget());
    expect(codes(r)).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.learning.status).toBe("pilot");
    expect(r.learning.counts).toEqual({ discovered: 5, audited: 4, pending: 1, unavailable: 0 });
    expect(Object.keys(r.learning.lessons)).toHaveLength(3);
    expect(r.learning.relationships).toHaveLength(5);
    expect(r.learning.relationships[0]!.provenance).toEqual({ file: "relationships/pilot.json", sourceCommit: "abc1234" });
    expect(r.learning.stale).toBe(false);
  });

  it("warns (not errors) about needs_review required edges and uninventoried lessons", () => {
    const r = importHandoff(fresh(), fxTarget());
    const warnings = r.issues.filter((i) => i.level === "warning").map((i) => i.message).join("\n");
    expect(warnings).toMatch(/needs_review/);
    expect(warnings).toMatch(/not in inventory/);
  });

  it("rejects references to lessons that do not exist", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows).push(rel("fx.logic", "fx.ghost"));
    const r = importHandoff(raw, fxTarget());
    expect(r.ok).toBe(false);
    expect(codes(r)).toContain("unknown-lesson");
    expect(r.learning.relationships).toHaveLength(0); // all-or-nothing
  });

  it("rejects duplicates, including reversed symmetric pairs", () => {
    const raw = fresh();
    const rows = raw.files["relationships/pilot.json"] as Rows;
    rows.push(rel("fx.logic", "fx.critical"));
    rows.push(rel("fx.logic", "fx.recall", "complementary_lesson"), rel("fx.recall", "fx.logic", "complementary_lesson"));
    const r = importHandoff(raw, fxTarget());
    expect(codes(r).filter((c) => c === "duplicate")).toHaveLength(2);
  });

  it("rejects self-loops", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows).push(rel("fx.logic", "fx.logic", "complementary_lesson"));
    expect(codes(importHandoff(raw, fxTarget()))).toContain("self-loop");
  });

  it("rejects cycles among reviewed required prerequisites", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows).push(rel("fx.decide", "fx.logic"));
    const r = importHandoff(raw, fxTarget());
    expect(codes(r)).toContain("required-cycle");
  });

  it("does not treat needs_review required edges as part of the enforced DAG", () => {
    const raw = fresh();
    // decide → meta closes a loop only through the needs_review edge meta → decide
    (raw.files["relationships/pilot.json"] as Rows).push(rel("fx.decide", "fx.meta"));
    expect(codes(importHandoff(raw, fxTarget()))).not.toContain("required-cycle");
  });

  it("rejects path sequences that put a lesson before its required prerequisite", () => {
    const raw = fresh();
    const steps = (raw.files["paths.json"] as { steps: { order: number }[] }[])[0]!.steps;
    steps[0]!.order = 9; // logic after critical
    expect(codes(importHandoff(raw, fxTarget()))).toContain("invalid-path-sequence");
  });

  it("rejects assessments without criteria, and diagnostics without readiness criteria", () => {
    const raw = fresh();
    const a = raw.files["assessments/pilot.json"] as { rubric: unknown[]; readinessCriteria: unknown[] }[];
    a[0]!.readinessCriteria = [];
    a[1]!.rubric = [];
    const errs = codes(importHandoff(raw, fxTarget()));
    expect(errs.filter((c) => c === "missing-assessment-criteria").length).toBeGreaterThanOrEqual(2);
  });

  it("rejects manifest counts that do not reconcile with inventory", () => {
    const raw = fresh();
    (raw.files["manifest.json"] as { totalAudited: number }).totalAudited = 5;
    expect(codes(importHandoff(raw, fxTarget()))).toContain("count-mismatch");
  });

  it("rejects a 'complete' manifest while lessons are pending", () => {
    const raw = fresh();
    (raw.files["manifest.json"] as { status: string }).status = "complete";
    expect(codes(importHandoff(raw, fxTarget()))).toContain("count-mismatch");
  });

  it("rejects inventory entries for lessons removed from content (stale ids) and flags stale revisions", () => {
    const { "fx.meta": _removed, ...rest } = fxTarget().lessons;
    const r = importHandoff(fresh(), fxTarget({ lessons: rest, currentCommit: "def5678" }));
    expect(codes(r)).toContain("unknown-lesson");
    expect(r.issues.some((i) => i.code === "stale-revision")).toBe(true);
  });

  it("treats a newer commit as stale only when lesson content changed since the audit", () => {
    const stale = (changes: string[] | null) =>
      importHandoff(fresh(), fxTarget({ currentCommit: "def5678", contentChangesSince: () => changes })).issues.some((i) => i.code === "stale-revision");
    expect(stale([])).toBe(false); // code-only commits since the audit
    expect(stale(["content/disciplines/x/lessons/y.md"])).toBe(true);
    expect(stale(null)).toBe(true); // unknown (e.g. shallow clone) → stay cautious
  });

  it("rejects batches listed in the manifest but missing, and ignores unlisted ones with a warning", () => {
    const raw = fresh();
    (raw.files["manifest.json"] as { batches: string[] }).batches.push("lessons/batch-02.json");
    raw.files["relationships/draft.json"] = [rel("fx.decide", "fx.logic")]; // would be a cycle — but it is not listed
    const r = importHandoff(raw, fxTarget());
    expect(codes(r)).toEqual(["missing-file"]);
    expect(r.issues.some((i) => i.code === "unlisted-batch")).toBe(true);
  });

  it("rejects knowledge edges to unknown nodes", () => {
    const raw = fresh();
    (raw.files["knowledge-edges.json"] as Rows).push({
      sourceNodeKey: "n.logic",
      targetNodeKey: "n.nowhere",
      type: "extends",
      reason: "x",
      evidence: [],
      reviewStatus: "reviewed",
    });
    expect(codes(importHandoff(raw, fxTarget()))).toContain("unknown-node");
  });

  it("reports schema errors per row with the field path", () => {
    const raw = fresh();
    (raw.files["relationships/pilot.json"] as Rows).push({ ...rel("fx.logic", "fx.recall"), type: "kinda_related" });
    const r = importHandoff(raw, fxTarget());
    expect(r.issues.find((i) => i.code === "schema")?.message).toMatch(/relationships\/pilot\.json\[5\]: type/);
  });

  it("is repeatable: importing the same bundle twice gives identical output", () => {
    expect(JSON.stringify(importHandoff(fresh(), fxTarget()).learning)).toBe(JSON.stringify(importHandoff(fresh(), fxTarget()).learning));
  });

  it("partial import: a pilot bundle leaves lessons outside it untouched (absent, not deleted)", () => {
    const r = importHandoff(fresh(), fxTarget());
    expect(r.learning.lessons["fx.unaudited"]).toBeUndefined();
    expect(r.learning.inventory["fx.unaudited"]).toBeUndefined();
  });

  it("finds cycles", () => {
    expect(findCycles([{ source: "a", target: "b" }, { source: "b", target: "a" }])).toEqual([["a", "b", "a"]]);
    expect(findCycles([{ source: "a", target: "b" }])).toEqual([]);
  });
});

describe("handoff loader", () => {
  it("returns null without a manifest and reads nested JSON files with relative keys", async () => {
    const dir = mkdtempSync(join(tmpdir(), "aom-handoff-"));
    expect(await loadHandoff(dir)).toBeNull();
    mkdirSync(join(dir, "lessons"));
    writeFileSync(join(dir, "manifest.json"), "﻿{}");
    writeFileSync(join(dir, "lessons", "a.json"), "[");
    const raw = await loadHandoff(dir);
    expect(Object.keys(raw!.files).sort()).toEqual(["lessons/a.json", "manifest.json"]);
    expect(raw!.files["manifest.json"]).toEqual({});
    expect(raw!.files["lessons/a.json"]).toHaveProperty("__parseError");
  });
});
