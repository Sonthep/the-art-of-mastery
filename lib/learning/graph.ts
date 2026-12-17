/**
 * Lesson relationship graph built from (a) the imported curriculum handoff and
 * (b) existing lesson frontmatter. Pure and deterministic.
 *
 * Semantics:
 *  - Only `required_prerequisite` edges with reviewStatus "reviewed" constrain readiness.
 *  - Existing frontmatter `prerequisites` are curriculum-authored guidance; they are
 *    surfaced as `recommended_prerequisite` (source "content") and never lock a lesson.
 */
import type { CompiledLearning, RelationshipType, ReviewStatus } from "./contract";

export interface GraphLesson {
  id: string;
  disciplineId: string;
  prerequisites: string[];
  relatedLessons: string[];
  level: number;
  estimatedMinutes: number;
  order: number;
  readable: boolean;
}

export interface Edge {
  source: string;
  target: string;
  type: RelationshipType;
  reason: string;
  reviewStatus: ReviewStatus;
  origin: "handoff" | "content";
  /** True only for reviewed required prerequisites. */
  enforced: boolean;
}

export interface LessonGraph {
  lessons: Record<string, GraphLesson>;
  edges: Edge[];
  /** target → incoming edges */
  incoming: Map<string, Edge[]>;
  /** source → outgoing edges */
  outgoing: Map<string, Edge[]>;
  /** Lessons whose relationships were audited in the handoff (inventory status "audited"). */
  audited: Set<string>;
}

/** Either the full compiled data (tests, build) or the runtime core (relationships + audited ids). */
export type GraphSource = Pick<CompiledLearning, "relationships"> & ({ inventory: CompiledLearning["inventory"] } | { audited: string[] });

export function buildLessonGraph(lessons: Record<string, GraphLesson>, learning: GraphSource): LessonGraph {
  const edges: Edge[] = [];
  const seen = new Set<string>();
  for (const r of learning.relationships) {
    const key = `${r.sourceLessonId}|${r.targetLessonId}|${r.type}`;
    seen.add(key);
    edges.push({
      source: r.sourceLessonId,
      target: r.targetLessonId,
      type: r.type,
      reason: r.reason,
      reviewStatus: r.reviewStatus,
      origin: "handoff",
      enforced: r.type === "required_prerequisite" && r.reviewStatus === "reviewed",
    });
  }
  for (const l of Object.values(lessons)) {
    for (const pre of l.prerequisites) {
      if (!lessons[pre]) continue;
      // A handoff edge for the same pair supersedes the frontmatter hint.
      if (seen.has(`${pre}|${l.id}|required_prerequisite`) || seen.has(`${pre}|${l.id}|recommended_prerequisite`)) continue;
      edges.push({
        source: pre,
        target: l.id,
        type: "recommended_prerequisite",
        reason: "ระบุไว้เป็นบทที่ควรเรียนก่อนในบทเรียนต้นฉบับ",
        reviewStatus: "reviewed",
        origin: "content",
        enforced: false,
      });
    }
  }
  const incoming = new Map<string, Edge[]>();
  const outgoing = new Map<string, Edge[]>();
  for (const e of edges) {
    incoming.set(e.target, [...(incoming.get(e.target) ?? []), e]);
    outgoing.set(e.source, [...(outgoing.get(e.source) ?? []), e]);
  }
  const audited = new Set(
    "audited" in learning
      ? learning.audited
      : Object.values(learning.inventory)
          .filter((e) => e.status === "audited")
          .map((e) => e.lessonId),
  );
  return { lessons, edges, incoming, outgoing, audited };
}

export function enforcedPrerequisites(graph: LessonGraph, lessonId: string): Edge[] {
  return (graph.incoming.get(lessonId) ?? []).filter((e) => e.enforced);
}

export function recommendedPrerequisites(graph: LessonGraph, lessonId: string): Edge[] {
  return (graph.incoming.get(lessonId) ?? []).filter(
    (e) => e.type === "recommended_prerequisite" || (e.type === "required_prerequisite" && !e.enforced),
  );
}

export function relatedEdges(graph: LessonGraph, lessonId: string, types: RelationshipType[]): Edge[] {
  const out = (graph.outgoing.get(lessonId) ?? []).filter((e) => types.includes(e.type));
  const symmetric = (graph.incoming.get(lessonId) ?? []).filter(
    (e) => types.includes(e.type) && (e.type === "complementary_lesson" || e.type === "cross_disciplinary_connection"),
  );
  return [...out, ...symmetric];
}

/**
 * All enforced (transitive) prerequisites of a lesson in a learnable order:
 * foundations first, ties broken by curriculum order. Safe on malformed input
 * (cycles are rejected at import; the visited set guards anyway).
 */
export function prerequisiteChain(graph: LessonGraph, lessonId: string): string[] {
  const out: string[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    visited.add(id);
    const pres = enforcedPrerequisites(graph, id)
      .map((e) => e.source)
      .sort((a, b) => (graph.lessons[a]?.order ?? 0) - (graph.lessons[b]?.order ?? 0));
    for (const p of pres) visit(p);
    if (id !== lessonId) out.push(id);
  };
  visit(lessonId);
  return out;
}

/** Bounded neighbourhood (any edge type) around a lesson, for legible dependency views. */
export function neighbourhood(graph: LessonGraph, lessonId: string, depth = 1): { nodes: string[]; edges: Edge[] } {
  const nodes = new Set([lessonId]);
  let frontier = [lessonId];
  for (let d = 0; d < depth; d++) {
    const next: string[] = [];
    for (const id of frontier)
      for (const e of [...(graph.incoming.get(id) ?? []), ...(graph.outgoing.get(id) ?? [])]) {
        const other = e.source === id ? e.target : e.source;
        if (!nodes.has(other)) {
          nodes.add(other);
          next.push(other);
        }
      }
    frontier = next;
  }
  const edges = graph.edges.filter((e) => nodes.has(e.source) && nodes.has(e.target));
  return { nodes: [...nodes], edges };
}
