import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  INTEGRATION_KIND,
  decideIntegrationEvidence,
  exerciseStatus,
  exercisesForLesson,
  instructionSteps,
} from "@/lib/learning/integration";
import type { EvidenceRecord, LearnerState, Progress } from "@/lib/learning/state";

const state = (p: Record<string, Progress> = {}, evidence: EvidenceRecord[] = []): LearnerState => ({
  progress: new Map(Object.entries(p)),
  evidence,
  overrides: [],
});
const ev = (lessonId: string, extra: Partial<EvidenceRecord>): EvidenceRecord => ({
  lessonId,
  assessmentKey: "int.x",
  kind: INTEGRATION_KIND,
  evidenceClass: "linked",
  level: 5,
  passed: true,
  createdAt: "2026-12-18T10:00:00.000Z",
  ...extra,
});

describe("instruction steps", () => {
  it("splits numbered instructions without rewording them", () => {
    expect(instructionSteps("1) อ่าน 2) เขียนสรุป 3) ทบทวน")).toEqual(["อ่าน", "เขียนสรุป", "ทบทวน"]);
  });

  it("keeps unnumbered or single-step text whole", () => {
    expect(instructionSteps("ทำตามสถานการณ์")).toEqual(["ทำตามสถานการณ์"]);
    expect(instructionSteps("1) ทำข้อเดียว")).toEqual(["1) ทำข้อเดียว"]);
  });

  it("splits every exercise in the real handoff into its numbered steps", () => {
    const url = new URL("../docs/learning-architecture/curriculum/integration-exercises.json", import.meta.url);
    const exercises = JSON.parse(readFileSync(url, "utf8")) as { exerciseKey: string; instructions: string }[];
    expect(exercises.length).toBeGreaterThan(0);
    for (const e of exercises) {
      const steps = instructionSteps(e.instructions);
      const numbered = e.instructions.match(/(?:^|\s)\d{1,2}\)\s/g)?.length ?? 0;
      expect(steps.length, e.exerciseKey).toBe(numbered >= 2 ? numbered : 1);
      // Nothing is lost: the steps, rejoined, contain every word of the original.
      expect(steps.join(" ").replace(/\s+/g, ""), e.exerciseKey).toBe(e.instructions.replace(/\d{1,2}\)\s/g, "").replace(/\s+/g, ""));
    }
  });
});

describe("integration evidence policy", () => {
  it("records no level until every criterion is confirmed", () => {
    const d = decideIntegrationEvidence(4, 3, 5, true);
    expect(d).toMatchObject({ level: null, passed: false, evidenceClass: "linked" });
    expect(d.explanation).toContain("3/4");
  });

  it("counts a level with an artifact as linked evidence", () => {
    expect(decideIntegrationEvidence(4, 4, 5, true)).toMatchObject({ level: 5, passed: true, evidenceClass: "linked" });
  });

  it("keeps a level without an artifact self-reported", () => {
    expect(decideIntegrationEvidence(4, 4, 5, false)).toMatchObject({ level: 5, evidenceClass: "self_reported" });
  });

  it("clamps claims to the integration range and never trusts out-of-range counts", () => {
    expect(decideIntegrationEvidence(2, 2, 9, true).level).toBe(6);
    expect(decideIntegrationEvidence(2, 2, 1, true).level).toBe(3);
    expect(decideIntegrationEvidence(2, 7, 5, true).level).toBe(5);
    expect(decideIntegrationEvidence(0, 0, 5, true)).toMatchObject({ level: null, passed: false });
  });
});

describe("exercise status", () => {
  const exercise = { exerciseKey: "int.x", lessonIds: ["a", "b", "c", "missing"] };
  const exists = (id: string) => id !== "missing";

  it("ignores lessons the app does not have and counts preparation from progress or evidence", () => {
    const s = exerciseStatus(exercise, state({ a: "completed", b: "in_progress" }, [ev("c", { kind: "understanding", assessmentKey: "assess.c", evidenceClass: "objective", level: 2 })]), exists);
    expect(s.lessonIds).toEqual(["a", "b", "c"]);
    expect(s.preparedLessonIds).toEqual(["a", "c"]);
    expect(s).toMatchObject({ submissions: 0, bestLinkedLevel: null, bestSelfReportedLevel: null });
  });

  it("summarises this exercise's submissions only, keeping self-reported levels apart", () => {
    const evidence = [
      ev("a", {}),
      ev("b", {}),
      ev("a", { createdAt: "2026-12-19T10:00:00.000Z", evidenceClass: "self_reported", level: 6 }),
      ev("a", { createdAt: "2026-12-20T10:00:00.000Z", level: null, passed: false }),
      ev("a", { assessmentKey: "int.other", level: 6 }),
    ];
    expect(exerciseStatus(exercise, state({}, evidence), exists)).toMatchObject({ submissions: 3, bestLinkedLevel: 5, bestSelfReportedLevel: 6 });
  });

  it("finds the exercises that use a lesson", () => {
    expect(exercisesForLesson([exercise, { exerciseKey: "int.y", lessonIds: ["z"] }], "b").map((e) => e.lessonIds)).toEqual([exercise.lessonIds]);
  });
});
