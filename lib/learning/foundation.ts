/**
 * Phase 1 "Foundations of Mastery" — the release scope of the Foundation RC.
 *
 * The Foundation paths come only from the reviewed curriculum handoff (paths.json kinds
 * `foundation_core` / `foundation_extended`). Without a handoff there is no Foundation path:
 * nothing is synthesized from other data.
 */
import { progressOf, type LearnerState, type Progress } from "./state";

export const FOUNDATION_KINDS = ["foundation_core", "foundation_extended"] as const;
export type FoundationKind = (typeof FOUNDATION_KINDS)[number];

export interface PathLike {
  key: string;
  title: string;
  description: string;
  kind: string;
  steps: { lessonId: string; phase: number | null; reason: string }[];
}

export interface FoundationPath extends PathLike {
  kind: FoundationKind;
}

/** Foundation paths in release order (core first). Empty when no handoff provides them. */
export function foundationPaths(paths: PathLike[]): FoundationPath[] {
  return FOUNDATION_KINDS.flatMap((k) => paths.filter((p): p is FoundationPath => p.kind === k));
}

/** All lesson ids in the Foundation scope (deduplicated, path order). */
export function foundationLessonIds(paths: PathLike[]): string[] {
  return [...new Set(foundationPaths(paths).flatMap((p) => p.steps.map((s) => s.lessonId)))];
}

export interface PathProgress {
  total: number;
  completed: number;
  inProgress: number;
  /** First step not yet completed (in-progress steps first), or null when the path is done. */
  nextLessonId: string | null;
  byLesson: Record<string, Progress>;
}

export function pathProgress(path: PathLike, state: LearnerState): PathProgress {
  const byLesson = Object.fromEntries(path.steps.map((s) => [s.lessonId, progressOf(state, s.lessonId)]));
  const ids = path.steps.map((s) => s.lessonId);
  const next = ids.find((id) => byLesson[id] === "in_progress") ?? ids.find((id) => byLesson[id] !== "completed") ?? null;
  return {
    total: ids.length,
    completed: ids.filter((id) => byLesson[id] === "completed").length,
    inProgress: ids.filter((id) => byLesson[id] === "in_progress").length,
    nextLessonId: next,
    byLesson,
  };
}
