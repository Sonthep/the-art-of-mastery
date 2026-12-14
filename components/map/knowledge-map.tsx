"use client";

import "@xyflow/react/dist/style.css";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Background, Controls, MarkerType, MiniMap, ReactFlow, type Edge, type Node } from "@xyflow/react";

export interface MapData {
  disciplines: { id: string; title: string; number: number }[];
  modules: { id: string; title: string; disciplineId: string }[];
  topics: { id: string; title: string; moduleId: string; disciplineId: string; lessons: number; published: number }[];
  /** module → topic owned by another discipline (canonical cross-references) */
  refs: { moduleId: string; topicId: string }[];
  /** discipline-level relations derived from cross-references and related lessons */
  disciplineLinks: { source: string; target: string; weight: number }[];
  concepts: { id: string; title: string; disciplines: string[] }[];
  custom: { id: string; label: string; disciplineId: string | null }[];
  customEdges: { id: string; source: string; target: string; relation: string }[];
  lessonTopic: Record<string, string>;
}

const R = 520;

function polar(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

const baseNode = {
  borderRadius: 10,
  fontSize: 12,
  padding: "8px 10px",
  color: "var(--text)",
  background: "var(--surface)",
  border: "1px solid var(--border)",
  width: "auto",
  maxWidth: 200,
} as const;

export function KnowledgeMap({ data }: { data: MapData }) {
  const router = useRouter();
  const [expandedDisciplines, setExpandedDisciplines] = useState<Set<string>>(new Set());
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [showConcepts, setShowConcepts] = useState(false);
  const [showMine, setShowMine] = useState(true);
  const [showLinks, setShowLinks] = useState(true);

  const { nodes, edges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    const pos = new Map<string, { x: number; y: number }>();
    const n = data.disciplines.length;

    data.disciplines.forEach((d, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const p = polar(0, 0, R, angle);
      pos.set(`discipline:${d.id}`, p);
      const expanded = expandedDisciplines.has(d.id);
      nodes.push({
        id: `discipline:${d.id}`,
        position: p,
        data: { label: `${d.number}. ${d.title}` },
        style: {
          ...baseNode,
          fontWeight: 600,
          fontSize: 13,
          border: `1px solid ${expanded ? "var(--accent)" : "var(--border)"}`,
          background: "var(--elevated)",
        },
      });

      if (!expanded) return;
      const mods = data.modules.filter((m) => m.disciplineId === d.id);
      mods.forEach((m, j) => {
        const spread = Math.min(Math.PI / 1.6, 0.32 * mods.length);
        const a = angle - spread / 2 + (mods.length === 1 ? spread / 2 : (j / (mods.length - 1)) * spread);
        const mp = polar(p.x, p.y, 260, a);
        pos.set(`module:${m.id}`, mp);
        const mExpanded = expandedModules.has(m.id);
        nodes.push({
          id: `module:${m.id}`,
          position: mp,
          data: { label: m.title },
          style: { ...baseNode, border: `1px solid ${mExpanded ? "var(--accent)" : "var(--border)"}` },
        });
        edges.push({ id: `e-d-${m.id}`, source: `discipline:${d.id}`, target: `module:${m.id}`, style: { stroke: "var(--border)" } });

        if (!mExpanded) return;
        const topics = data.topics.filter((t) => t.moduleId === m.id);
        const refTopics = data.refs.filter((r) => r.moduleId === m.id);
        const all = [...topics.map((t) => ({ kind: "topic" as const, t })), ...refTopics.map((r) => ({ kind: "ref" as const, r }))];
        all.forEach((item, k) => {
          const spreadT = Math.min(Math.PI / 1.4, 0.28 * all.length);
          const at = a - spreadT / 2 + (all.length === 1 ? spreadT / 2 : (k / (all.length - 1)) * spreadT);
          const tp = polar(mp.x, mp.y, 210, at);
          if (item.kind === "topic") {
            const t = item.t;
            pos.set(`topic:${t.id}`, tp);
            nodes.push({
              id: `topic:${t.id}`,
              position: tp,
              data: { label: `${t.title}${t.lessons ? ` · ${t.published}/${t.lessons}` : ""}` },
              style: { ...baseNode, fontSize: 11, color: t.published ? "var(--text)" : "var(--muted)" },
            });
            edges.push({ id: `e-m-${t.id}`, source: `module:${m.id}`, target: `topic:${t.id}`, style: { stroke: "var(--border)" } });
          } else {
            const target = data.topics.find((t) => t.id === item.r.topicId);
            const nid = `ref:${m.id}:${item.r.topicId}`;
            pos.set(nid, tp);
            nodes.push({
              id: nid,
              position: tp,
              data: { label: `↗ ${target?.title ?? item.r.topicId}` },
              style: { ...baseNode, fontSize: 11, borderStyle: "dashed", color: "var(--info)" },
            });
            edges.push({ id: `e-r-${nid}`, source: `module:${m.id}`, target: nid, style: { stroke: "var(--info)", strokeDasharray: "4 4" } });
          }
        });
      });
    });

    if (showLinks) {
      for (const l of data.disciplineLinks) {
        edges.push({
          id: `dl-${l.source}-${l.target}`,
          source: `discipline:${l.source}`,
          target: `discipline:${l.target}`,
          style: { stroke: "var(--accent)", strokeOpacity: 0.35, strokeWidth: Math.min(3, 0.8 + l.weight * 0.4), strokeDasharray: "2 4" },
        });
      }
    }

    if (showConcepts) {
      data.concepts.forEach((c, i) => {
        const anchors = c.disciplines.map((d) => pos.get(`discipline:${d}`)).filter((p): p is { x: number; y: number } => Boolean(p));
        const cx = anchors.reduce((s, p) => s + p.x, 0) / (anchors.length || 1);
        const cy = anchors.reduce((s, p) => s + p.y, 0) / (anchors.length || 1);
        const jitter = polar(0, 0, 70 + (i % 3) * 30, i * 2.39996);
        const p = { x: cx * 0.55 + jitter.x, y: cy * 0.55 + jitter.y };
        pos.set(`concept:${c.id}`, p);
        nodes.push({
          id: `concept:${c.id}`,
          position: p,
          data: { label: c.title },
          style: { ...baseNode, fontSize: 11, borderRadius: 999, border: "1px solid var(--accent)", color: "var(--accent)" },
        });
        for (const d of c.disciplines) {
          edges.push({ id: `ce-${c.id}-${d}`, source: `concept:${c.id}`, target: `discipline:${d}`, style: { stroke: "var(--accent)", strokeOpacity: 0.25 } });
        }
      });
    }

    if (showMine) {
      data.custom.forEach((c, i) => {
        const anchor = c.disciplineId ? pos.get(`discipline:${c.disciplineId}`) : undefined;
        const j = polar(0, 0, 90, i * 2.39996 + 1);
        const p = anchor ? { x: anchor.x * 1.35 + j.x, y: anchor.y * 1.35 + j.y } : { x: j.x * 2.2, y: j.y * 2.2 };
        pos.set(`custom:${c.id}`, p);
        nodes.push({
          id: `custom:${c.id}`,
          position: p,
          data: { label: c.label },
          style: { ...baseNode, fontSize: 11, border: "1px solid var(--success)", color: "var(--success)" },
        });
      });
      // Resolve a reference to the most specific node currently visible.
      const visible = (ref: string): string | null => {
        if (pos.has(ref)) return ref;
        const [kind, ...rest] = ref.split(":");
        const id = rest.join(":");
        if (kind === "lesson") {
          const topicId = data.lessonTopic[id];
          if (topicId && pos.has(`topic:${topicId}`)) return `topic:${topicId}`;
          const disciplineId = id.split(".")[0];
          return pos.has(`discipline:${disciplineId}`) ? `discipline:${disciplineId}` : null;
        }
        return null;
      };
      for (const e of data.customEdges) {
        const s = visible(e.source);
        const t = visible(e.target);
        if (!s || !t || s === t) continue;
        edges.push({
          id: `ue-${e.id}`,
          source: s,
          target: t,
          label: e.relation === "related" ? undefined : e.relation,
          labelStyle: { fill: "var(--muted)", fontSize: 10 },
          labelBgStyle: { fill: "var(--bg)" },
          markerEnd: { type: MarkerType.ArrowClosed, color: "var(--success)" },
          style: { stroke: "var(--success)", strokeOpacity: 0.7 },
        });
      }
    }

    return { nodes, edges };
  }, [data, expandedDisciplines, expandedModules, showConcepts, showMine, showLinks]);

  function onNodeClick(_: unknown, node: Node) {
    const [kind, ...rest] = node.id.split(":");
    const id = rest.join(":");
    if (kind === "discipline") {
      setExpandedDisciplines((s) => {
        const next = new Set(s);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    } else if (kind === "module") {
      setExpandedModules((s) => {
        const next = new Set(s);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    } else if (kind === "topic") {
      router.push(`/curriculum/${id.split(".")[0]}#${id}`);
    } else if (kind === "ref") {
      const topicId = rest.slice(1).join(":");
      router.push(`/curriculum/${topicId.split(".")[0]}#${topicId}`);
    } else if (kind === "concept") {
      router.push(`/library/${id}`);
    } else if (kind === "custom") {
      router.push(`/library/custom/${id}`);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={showLinks} onChange={(e) => setShowLinks(e.target.checked)} className="accent-[var(--accent)]" /> ความเชื่อมโยงข้ามศาสตร์
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={showConcepts} onChange={(e) => setShowConcepts(e.target.checked)} className="accent-[var(--accent)]" /> แนวคิดในคลัง ({data.concepts.length})
        </label>
        <label className="flex items-center gap-1.5">
          <input type="checkbox" checked={showMine} onChange={(e) => setShowMine(e.target.checked)} className="accent-[var(--accent)]" /> ความรู้ของฉัน ({data.custom.length})
        </label>
        <button
          type="button"
          className="rounded border border-border px-2 py-1 hover:text-text"
          onClick={() => {
            setExpandedDisciplines(new Set());
            setExpandedModules(new Set());
          }}
        >
          ยุบทั้งหมด
        </button>
        <span>แสดง {nodes.length} โหนด · คลิกศาสตร์/โมดูลเพื่อขยาย · คลิกหัวข้อเพื่อเปิด</span>
      </div>
      <div className="h-[70dvh] overflow-hidden rounded-xl border border-border">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodeClick={onNodeClick}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.15}
          maxZoom={2}
          nodesDraggable
          nodesConnectable={false}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="var(--border)" gap={24} size={1} />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable nodeColor="var(--border)" maskColor="rgb(0 0 0 / 0.35)" />
        </ReactFlow>
      </div>
    </div>
  );
}
