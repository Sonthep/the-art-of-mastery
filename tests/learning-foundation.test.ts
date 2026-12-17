import { describe, expect, it } from "vitest";
import { foundationLessonIds, foundationPaths, pathProgress, type PathLike } from "@/lib/learning/foundation";
import type { LearnerState, Progress } from "@/lib/learning/state";

const step = (lessonId: string) => ({ lessonId, phase: 1, reason: "why" });
const path = (key: string, kind: string, ids: string[]): PathLike => ({ key, title: key, description: "", kind, steps: ids.map(step) });
const state = (p: Record<string, Progress> = {}): LearnerState => ({ progress: new Map(Object.entries(p)), evidence: [], overrides: [] });

describe("foundation scope", () => {
  const paths = [
    path("roadmap", "roadmap", ["fx.a", "fx.z"]),
    path("ext", "foundation_extended", ["fx.c", "fx.a"]),
    path("core", "foundation_core", ["fx.a", "fx.b"]),
    path("yaml", "content", ["fx.y"]),
  ];

  it("selects only handoff foundation paths, core first", () => {
    expect(foundationPaths(paths).map((p) => p.key)).toEqual(["core", "ext"]);
    expect(foundationLessonIds(paths)).toEqual(["fx.a", "fx.b", "fx.c"]);
  });

  it("is empty without a handoff — nothing is synthesized from other paths", () => {
    expect(foundationPaths([path("yaml", "content", ["fx.y"]), path("roadmap", "roadmap", ["fx.a"])])).toEqual([]);
  });

  it("tracks progress and picks the in-progress step before the first unstarted one", () => {
    const core = path("core", "foundation_core", ["fx.a", "fx.b", "fx.c"]);
    expect(pathProgress(core, state()).nextLessonId).toBe("fx.a");
    const p = pathProgress(core, state({ "fx.a": "completed", "fx.c": "in_progress" }));
    expect(p).toMatchObject({ total: 3, completed: 1, inProgress: 1, nextLessonId: "fx.c" });
    expect(pathProgress(core, state({ "fx.a": "completed", "fx.b": "completed", "fx.c": "completed" })).nextLessonId).toBeNull();
  });
});
