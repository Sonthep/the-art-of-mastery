/**
 * Splits the compiled learning data into a small "core" bundled into the Worker and
 * bulky per-lesson/static parts served from Workers Static Assets (like lesson bodies).
 *
 * Why: the Worker must stay under the 3 MiB compressed Free Plan limit. The
 * pre-existing app is ~1.7 MiB gzip; a full 435-lesson handoff with assessments
 * and a knowledge graph can add megabytes. The core keeps only what every page needs
 * (relationship graph, paths, small indexes); the rest is fetched on demand.
 */
import type { AssessmentKind, CompiledLearning, Difficulty } from "./contract";

export interface LearningCore {
  status: CompiledLearning["status"];
  sourceCommit: string | null;
  stale: boolean;
  counts: CompiledLearning["counts"];
  /** Lesson ids whose relationships were audited (inventory status "audited"). */
  audited: string[];
  /** Relationships without `evidence[]` (not used at runtime; it stays in the handoff source). */
  relationships: (Omit<CompiledLearning["relationships"][number], "evidence"> & { evidence: [] })[];
  paths: CompiledLearning["paths"];
  skipped: Record<string, number>;
  /** Small per-lesson facts needed on list pages; full metadata is an asset. */
  lessonIndex: Record<string, { difficulty: Difficulty | null; estimatedStudyMinutes: number | null }>;
  /** assessmentKey → lesson + kind, so a key can be resolved without loading every assessment. */
  assessmentIndex: Record<string, { lessonId: string; kind: AssessmentKind }>;
  knowledgeCounts: { nodes: number; edges: number };
  extrasCounts: { integrationExercises: number; gaps: number };
}

/** Asset paths, relative to `/_content/`. Lesson ids are safe file names (validated content ids). */
export const learningAssetPath = {
  lessonMeta: (lessonId: string) => `learning/lessons/${lessonId}.json`,
  assessments: (lessonId: string) => `learning/assessments/${lessonId}.json`,
  knowledge: "learning/knowledge.json",
  extras: "learning/extras.json",
} as const;

export function emptyCore(): LearningCore {
  return splitForRuntime({
    status: "unavailable",
    sourceCommit: null,
    stale: false,
    counts: { discovered: 0, audited: 0, pending: 0, unavailable: 0 },
    inventory: {},
    lessons: {},
    relationships: [],
    paths: [],
    assessments: [],
    nodes: [],
    edges: [],
    integrationExercises: [],
    gaps: [],
    skipped: {},
  }).core;
}

export function splitForRuntime(l: CompiledLearning): { core: LearningCore; assets: Record<string, unknown> } {
  const assets: Record<string, unknown> = {};
  const lessonIndex: LearningCore["lessonIndex"] = {};
  for (const [id, meta] of Object.entries(l.lessons)) {
    lessonIndex[id] = { difficulty: meta.difficulty, estimatedStudyMinutes: meta.estimatedStudyMinutes };
    assets[learningAssetPath.lessonMeta(id)] = meta;
  }
  const assessmentIndex: LearningCore["assessmentIndex"] = {};
  const byLesson = new Map<string, CompiledLearning["assessments"]>();
  for (const a of l.assessments) {
    assessmentIndex[a.assessmentKey] = { lessonId: a.lessonId, kind: a.kind };
    byLesson.set(a.lessonId, [...(byLesson.get(a.lessonId) ?? []), a]);
  }
  for (const [lessonId, list] of byLesson) assets[learningAssetPath.assessments(lessonId)] = list;
  assets[learningAssetPath.knowledge] = { nodes: l.nodes, edges: l.edges };
  assets[learningAssetPath.extras] = { integrationExercises: l.integrationExercises, gaps: l.gaps };
  return {
    core: {
      status: l.status,
      sourceCommit: l.sourceCommit,
      stale: l.stale,
      counts: l.counts,
      audited: Object.values(l.inventory)
        .filter((e) => e.status === "audited")
        .map((e) => e.lessonId),
      relationships: l.relationships.map(({ evidence: _evidence, ...r }) => ({ ...r, evidence: [] as [] })),
      paths: l.paths,
      skipped: l.skipped,
      lessonIndex,
      assessmentIndex,
      knowledgeCounts: { nodes: l.nodes.length, edges: l.edges.length },
      extrasCounts: { integrationExercises: l.integrationExercises.length, gaps: l.gaps.length },
    },
    assets,
  };
}
