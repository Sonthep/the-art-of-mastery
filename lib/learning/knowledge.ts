/**
 * Knowledge-graph queries over the imported concept graph (knowledge-nodes/edges).
 * Separate from the lesson prerequisite graph by design (contract: `requires`
 * here means source requires target, not a lesson lock).
 */
import type { CompiledLearning, EdgeType, NodeType } from "./contract";

/** The knowledge-graph part of the compiled data (served as a static asset at runtime). */
export type KnowledgeData = Pick<CompiledLearning, "nodes" | "edges">;

export interface KnowledgeFilter {
  q?: string;
  nodeType?: NodeType | "";
  edgeType?: EdgeType | "";
  disciplineId?: string;
  /** lessonId → disciplineId, to filter nodes by the disciplines of their lessons */
  lessonDiscipline: Record<string, string>;
}

export function filterNodes(learning: KnowledgeData, f: KnowledgeFilter) {
  const q = f.q?.trim().toLowerCase() ?? "";
  const withEdgeType = f.edgeType
    ? new Set(learning.edges.filter((e) => e.type === f.edgeType).flatMap((e) => [e.sourceNodeKey, e.targetNodeKey]))
    : null;
  return learning.nodes.filter((n) => {
    if (f.nodeType && n.type !== f.nodeType) return false;
    if (withEdgeType && !withEdgeType.has(n.nodeKey)) return false;
    if (f.disciplineId && !n.lessonIds.some((l) => f.lessonDiscipline[l] === f.disciplineId) && n.nodeKey !== f.disciplineId) return false;
    if (q && !`${n.label} ${n.description} ${n.nodeKey}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function nodeDetail(learning: KnowledgeData, nodeKey: string) {
  const node = learning.nodes.find((n) => n.nodeKey === nodeKey);
  if (!node) return null;
  const out = learning.edges.filter((e) => e.sourceNodeKey === nodeKey);
  const inc = learning.edges.filter((e) => e.targetNodeKey === nodeKey);
  const label = (k: string) => learning.nodes.find((n) => n.nodeKey === k)?.label ?? k;
  return {
    node,
    /** What this node requires (source requires target). */
    requires: out.filter((e) => e.type === "requires").map((e) => ({ key: e.targetNodeKey, label: label(e.targetNodeKey), reason: e.reason })),
    /** Where this node is applied. */
    appliesTo: out.filter((e) => e.type === "applies_to").map((e) => ({ key: e.targetNodeKey, label: label(e.targetNodeKey), reason: e.reason })),
    connected: [...out.map((e) => ({ e, other: e.targetNodeKey })), ...inc.map((e) => ({ e, other: e.sourceNodeKey }))]
      .filter(({ e }) => e.type !== "requires" && e.type !== "applies_to")
      .map(({ e, other }) => ({ key: other, label: label(other), type: e.type, reason: e.reason })),
    requiredBy: inc.filter((e) => e.type === "requires").map((e) => ({ key: e.sourceNodeKey, label: label(e.sourceNodeKey), reason: e.reason })),
  };
}
