import { describe, expect, it } from "vitest";
import { skillsToPractice, type PracticeInput, type PracticeLesson } from "@/lib/learning/practice";
import type { EvidenceRecord, LearnerState, Progress } from "@/lib/learning/state";

const lesson = (id: string, order: number, extra: Partial<PracticeLesson> = {}): PracticeLesson => ({
  id,
  disciplineId: "thinking",
  order,
  readable: true,
  exercises: [],
  ...extra,
});
const lessons: Record<string, PracticeLesson> = {
  a: lesson("a", 1),
  b: lesson("b", 2),
  c: lesson("c", 3, { disciplineId: "wisdom" }),
  d: lesson("d", 4, { exercises: [{ id: "d-ex", title: "ลองทำ", estimatedMinutes: 20 }] }),
  e: lesson("e", 5),
};
const assessmentIndex: PracticeInput["assessmentIndex"] = {
  "a.diag": { lessonId: "a", kind: "diagnostic" },
  "a.under": { lessonId: "a", kind: "understanding" },
  "a.reflect": { lessonId: "a", kind: "reflection" },
  "a.practice": { lessonId: "a", kind: "practice" },
  "b.practice": { lessonId: "b", kind: "practice" },
  "c.transfer": { lessonId: "c", kind: "transfer" },
};
const state = (p: Record<string, Progress> = {}, evidence: EvidenceRecord[] = []): LearnerState => ({
  progress: new Map(Object.entries(p)),
  evidence,
  overrides: [],
});
const ev = (lessonId: string, assessmentKey: string, extra: Partial<EvidenceRecord>): EvidenceRecord => ({
  lessonId,
  assessmentKey,
  kind: assessmentIndex[assessmentKey]?.kind ?? "practice",
  evidenceClass: "objective",
  level: 2,
  passed: true,
  createdAt: "2026-12-18T10:00:00.000Z",
  ...extra,
});
const run = (s: LearnerState, extra: Partial<PracticeInput> = {}) =>
  skillsToPractice({ lessons, state: s, assessmentIndex, goals: { lessonIds: [], disciplineIds: [] }, ...extra });

describe("skills to practice", () => {
  it("suggests nothing for a learner with no activity", () => {
    expect(run(state())).toEqual([]);
  });

  it("asks a learner who completed a lesson to practise it, preferring the practice assessment", () => {
    const [s] = run(state({ a: "completed" }));
    expect(s).toMatchObject({ lessonId: "a", kind: "apply", href: "/lessons/a/assess/a.practice" });
    expect(s!.activity).toEqual({ type: "assessment", assessmentKey: "a.practice", assessmentKind: "practice" });
    expect(s!.reason).toContain("การอ่านจบยังไม่นับเป็นความเชี่ยวชาญ");
  });

  it("treats a passed objective check as studied, and names the verified level", () => {
    const [s] = run(state({}, [ev("b", "b.practice", { level: 2 })]));
    expect(s).toMatchObject({ lessonId: "b", kind: "apply" });
    expect(s!.reason).toContain("ระดับ 2");
  });

  it("stops suggesting a lesson once linked evidence reaches level 3", () => {
    const s = state({ a: "completed" }, [ev("a", "a.practice", { evidenceClass: "linked", level: 3 })]);
    expect(run(s)).toEqual([]);
  });

  it("keeps a self-reported level 3+ on the list and asks for an artifact", () => {
    const s = state({ a: "completed" }, [ev("a", "a.practice", { evidenceClass: "self_reported", level: 4 })]);
    const [x] = run(s);
    expect(x!.reason).toContain("ประเมินตนเองไว้ที่ระดับ 4");
  });

  it("falls back to the lesson's Training Ground exercise and skips lessons with nothing to practise", () => {
    const out = run(state({ d: "completed", e: "completed" }));
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ lessonId: "d", href: "/training/exercise/d-ex" });
    expect(out[0]!.activity).toMatchObject({ type: "exercise", estimatedMinutes: 20 });
  });

  it("suggests a retry when the latest attempt failed, but not after a later pass", () => {
    const failed = ev("a", "a.under", { passed: false, level: null, createdAt: "2026-12-18T11:00:00.000Z" });
    const [r] = run(state({}, [failed]));
    expect(r).toMatchObject({ lessonId: "a", kind: "retry", href: "/lessons/a/assess/a.under" });

    const passedLater = ev("a", "a.under", { createdAt: "2026-12-18T12:00:00.000Z" });
    const out = run(state({}, [failed, passedLater]));
    expect(out.map((x) => x.kind)).toEqual(["apply"]);
  });

  it("does not turn a failed diagnostic into a practice item", () => {
    const s = state({}, [ev("a", "a.diag", { passed: false, level: null })]);
    expect(run(s)).toEqual([]);
  });

  it("orders retries first, then goal lessons, goal disciplines, recency and curriculum order", () => {
    const s = state({ a: "completed", b: "completed", c: "completed" }, [
      ev("d", "x.unknown", { passed: false }), // unknown assessment: ignored
      ev("b", "b.practice", { passed: false, level: null, kind: "practice" }),
    ]);
    const out = run(s, {
      goals: { lessonIds: [], disciplineIds: ["wisdom"] },
      lastActivity: { a: "2026-12-17T09:00:00.000Z", c: "2026-12-10T09:00:00.000Z" },
    });
    expect(out.map((x) => [x.lessonId, x.kind, x.goal])).toEqual([
      ["b", "retry", null],
      ["c", "apply", "discipline"],
      ["a", "apply", null],
    ]);
    const goalFirst = run(state({ a: "completed", c: "completed" }), { goals: { lessonIds: ["a"], disciplineIds: ["wisdom"] } });
    expect(goalFirst.map((x) => x.lessonId)).toEqual(["a", "c"]);
    expect(goalFirst[0]!.reason).toContain("เป้าหมายของคุณ");
  });

  it("respects the limit and gives the same answer for the same state", () => {
    const s = state({ a: "completed", b: "completed", c: "completed", d: "completed" });
    expect(run(s, { limit: 2 })).toHaveLength(2);
    expect(run(s)).toEqual(run(s));
  });
});
