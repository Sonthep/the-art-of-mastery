import { describe, expect, it } from "vitest";
import { crossDisciplinary, type CrossExercise, type CrossInput } from "@/lib/learning/cross";
import { buildLessonGraph, type GraphLesson, type GraphSource } from "@/lib/learning/graph";
import { INTEGRATION_KIND } from "@/lib/learning/integration";
import type { EvidenceRecord, LearnerState, Progress } from "@/lib/learning/state";

const L = (id: string, disciplineId: string, order: number, readable = true): GraphLesson => ({
  id,
  disciplineId,
  prerequisites: [],
  relatedLessons: [],
  level: 1,
  estimatedMinutes: 20,
  order,
  readable,
});
const lessons: Record<string, GraphLesson> = {
  t1: L("t1", "thinking", 1),
  t2: L("t2", "thinking", 2),
  w1: L("w1", "wisdom", 3),
  w2: L("w2", "wisdom", 4),
  s1: L("s1", "strategy", 5),
  x1: L("x1", "strategy", 6, false),
};
type Rel = GraphSource["relationships"][number];
const rel = (sourceLessonId: string, targetLessonId: string, type: Rel["type"], reviewStatus: Rel["reviewStatus"] = "reviewed") =>
  ({ sourceLessonId, targetLessonId, type, reason: `เหตุผล ${sourceLessonId}→${targetLessonId}`, evidence: ["x"], reviewStatus }) as Rel;
const graph = buildLessonGraph(lessons, {
  audited: [],
  relationships: [
    rel("t1", "w1", "cross_disciplinary_connection"), // symmetric
    rel("t1", "t2", "cross_disciplinary_connection"), // same discipline: ignored
    rel("w2", "t1", "cross_disciplinary_connection"), // reached from t1 via the symmetric rule
    rel("t1", "s1", "practical_application"), // directed
    rel("s1", "w2", "practical_application"), // directed away from s1 only
    rel("t1", "x1", "practical_application"), // unreadable target: ignored
    rel("w1", "s1", "cross_disciplinary_connection", "needs_review"), // not reviewed: ignored
  ],
});
const exercises: CrossExercise[] = [
  { exerciseKey: "int.a", title: "แบบฝึก A", lessonIds: ["t1", "w1", "w2"], disciplineIds: ["thinking", "wisdom"] },
  { exerciseKey: "int.b", title: "แบบฝึก B", lessonIds: ["t1", "s1"], disciplineIds: ["thinking", "strategy"] },
  { exerciseKey: "int.c", title: "แบบฝึก C", lessonIds: ["w2", "s1"], disciplineIds: ["wisdom", "strategy"] },
];
const titles = { t1: "คิด 1", t2: "คิด 2", w1: "ปัญญา 1", w2: "ปัญญา 2", s1: "กลยุทธ์ 1" };
const state = (p: Record<string, Progress> = {}, evidence: EvidenceRecord[] = []): LearnerState => ({
  progress: new Map(Object.entries(p)),
  evidence,
  overrides: [],
});
const integration = (key: string, lessonId: string, evidenceClass: EvidenceRecord["evidenceClass"], level: number): EvidenceRecord => ({
  lessonId,
  assessmentKey: key,
  kind: INTEGRATION_KIND,
  evidenceClass,
  level,
  passed: true,
  createdAt: "2026-12-18T10:00:00.000Z",
});
const run = (s: LearnerState, extra: Partial<CrossInput> = {}) =>
  crossDisciplinary({ graph, state: s, exercises, titles, goals: { lessonIds: [], disciplineIds: [] }, ...extra });

describe("cross-disciplinary application", () => {
  it("suggests nothing before the learner has studied anything", () => {
    expect(run(state())).toEqual([]);
  });

  it("puts fully prepared exercises before partly prepared ones and names what is missing", () => {
    const out = run(state({ t1: "completed", s1: "completed" }), { limit: 5, maxExercises: 3 });
    const ex = out.filter((x) => x.type === "exercise");
    expect(ex.map((x) => [x.exerciseKey, x.stage, `${x.prepared}/${x.total}`])).toEqual([
      ["int.b", "ready", "2/2"],
      ["int.c", "preparing", "1/2"],
      ["int.a", "preparing", "1/3"],
    ]);
    expect(ex[2]!.reason).toContain('ยังขาด "ปัญญา 1", "ปัญญา 2"');
    expect(ex[0]!.href).toBe("/integration/int.b");
  });

  it("drops an exercise once it has linked evidence, and asks for an artifact after a self-report", () => {
    const s = state({ t1: "completed", s1: "completed" }, [integration("int.b", "t1", "linked", 5)]);
    expect(run(s, { limit: 5 }).some((x) => x.type === "exercise" && x.exerciseKey === "int.b")).toBe(false);

    const self = state({ t1: "completed" }, [integration("int.a", "t1", "self_reported", 4)]);
    const [first] = run(self);
    expect(first).toMatchObject({ type: "exercise", exerciseKey: "int.a", stage: "confirm" });
    expect(first!.type === "exercise" && first!.reason).toContain("ระดับ 4");
  });

  it("follows reviewed cross-discipline links from studied lessons to unfinished lessons", () => {
    const out = run(state({ t1: "completed" }), { maxExercises: 0, limit: 10 });
    const links = out.filter((x) => x.type === "connection");
    expect(links.map((x) => x.type === "connection" && [x.fromLessonId, x.toLessonId, x.relation])).toEqual([
      ["t1", "w1", "cross_disciplinary_connection"],
      ["t1", "w2", "cross_disciplinary_connection"],
      ["t1", "s1", "practical_application"],
    ]);
    expect(links[0]!.type === "connection" && links[0]!.reason).toBe("เหตุผล t1→w1");
  });

  it("does not follow a directed application backwards and skips completed targets", () => {
    const fromW2 = run(state({ w2: "completed" }), { maxExercises: 0, limit: 10 });
    expect(fromW2.map((x) => x.type === "connection" && x.toLessonId)).toEqual(["t1"]);
    const done = run(state({ t1: "completed", w1: "completed", w2: "completed", s1: "completed" }), { maxExercises: 0, limit: 10 });
    expect(done.filter((x) => x.type === "connection" && x.fromLessonId === "t1")).toEqual([]);
  });

  it("counts verified evidence of level 2 as studied, but not self-reports", () => {
    const ev = (evidenceClass: EvidenceRecord["evidenceClass"]): EvidenceRecord => ({
      lessonId: "s1",
      assessmentKey: "a",
      kind: "understanding",
      evidenceClass,
      level: 2,
      passed: true,
      createdAt: "2026-12-18T09:00:00.000Z",
    });
    expect(run(state({}, [ev("objective")]), { maxExercises: 0 }).map((x) => x.type === "connection" && x.toLessonId)).toEqual(["w2"]);
    expect(run(state({}, [ev("self_reported")]), { maxExercises: 0 })).toEqual([]);
  });

  it("ranks goals first, then recent activity, and respects the limits", () => {
    // t1 is studied through verified evidence (not completed), so w2 → t1 is still a valid target
    const understood: EvidenceRecord = { lessonId: "t1", assessmentKey: "a", kind: "understanding", evidenceClass: "objective", level: 2, passed: true, createdAt: "2026-12-17T12:00:00.000Z" };
    const s = state({ w2: "completed" }, [understood]);
    const byRecency = run(s, { maxExercises: 0, limit: 10, lastActivity: { w2: "2026-12-18T12:00:00.000Z", t1: "2026-12-17T12:00:00.000Z" } });
    expect(byRecency[0]).toMatchObject({ fromLessonId: "w2", toLessonId: "t1" });

    const byGoal = run(s, { maxExercises: 0, limit: 10, goals: { lessonIds: [], disciplineIds: ["strategy"] } });
    expect(byGoal[0]).toMatchObject({ toLessonId: "s1", goal: true });

    const out = run(state({ t1: "completed", s1: "completed" }));
    expect(out).toHaveLength(3);
    expect(out.filter((x) => x.type === "exercise")).toHaveLength(2);
    expect(run(state({ t1: "completed" }))).toEqual(run(state({ t1: "completed" })));
  });
});
