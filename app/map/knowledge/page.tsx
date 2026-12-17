import Link from "next/link";
import { getDiscipline, isReadable, registry } from "@/lib/content/registry";
import { EDGE_TYPES, NODE_TYPES, type EdgeType, type NodeType } from "@/lib/learning/contract";
import { filterNodes, nodeDetail } from "@/lib/learning/knowledge";
import { learning, LEARNING_STATUS_LABEL } from "@/lib/learning/runtime";
import { lessonMasteryLabel, masteryOf, progressOf } from "@/lib/learning/state";
import { getKnowledgeGraph, loadLearner } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";

export const metadata = { title: "Knowledge Graph" };

const NODE_LABEL: Record<NodeType, string> = {
  discipline: "ศาสตร์",
  domain: "ขอบเขต",
  concept: "แนวคิด",
  lesson: "บทเรียน",
  skill: "ทักษะ",
  principle: "หลักการ",
  practice: "การฝึก",
};
const EDGE_LABEL: Record<EdgeType, string> = {
  requires: "ต้องอาศัย",
  supports: "สนับสนุน",
  extends: "ต่อยอด",
  complements: "เสริมกัน",
  applies_to: "นำไปใช้กับ",
  integrates_with: "บูรณาการกับ",
};

type SP = { q?: string; type?: string; edge?: string; discipline?: string; node?: string; highlight?: string };

export default async function KnowledgeGraphPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { user } = await getContext();
  const [{ state }, graph] = await Promise.all([loadLearner(user.id), getKnowledgeGraph()]);
  const lessonDiscipline = Object.fromEntries(Object.values(registry.lessons).map((l) => [l.id, l.disciplineId]));
  const nodeType = (NODE_TYPES as readonly string[]).includes(sp.type ?? "") ? (sp.type as NodeType) : "";
  const edgeType = (EDGE_TYPES as readonly string[]).includes(sp.edge ?? "") ? (sp.edge as EdgeType) : "";
  const nodes = filterNodes(graph, { q: sp.q, nodeType, edgeType, disciplineId: sp.discipline, lessonDiscipline });
  const detail = sp.node ? nodeDetail(graph, sp.node) : null;
  const highlight = sp.highlight === "completed" || sp.highlight === "gaps" ? sp.highlight : "";
  const nodeState = (lessonIds: string[]) => {
    if (lessonIds.length === 0) return null;
    const done = lessonIds.filter((l) => progressOf(state, l) === "completed").length;
    return done === lessonIds.length ? "completed" : done === 0 ? "gap" : "partial";
  };
  const qs = (extra: Partial<SP>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...sp, ...extra })) if (v) p.set(k, v);
    return `/map/knowledge?${p.toString()}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/map" className="hover:text-text">Knowledge Map</Link> / Knowledge Graph
      </nav>
      <PageHeader
        eyebrow="Knowledge Graph"
        title="กราฟองค์ความรู้"
        description="ความสัมพันธ์ขององค์ความรู้จริงจากข้อมูลหลักสูตรที่ตรวจทานแล้ว (แนวคิด ทักษะ หลักการ การฝึก) — แยกจากภาพรวมเชิงปรัชญาในหน้า Sanctuary และจากลำดับพื้นฐานในแผนที่การเรียน"
      />

      {graph.nodes.length === 0 ? (
        <EmptyState
          title="ยังไม่มีข้อมูลกราฟองค์ความรู้"
          description={`${LEARNING_STATUS_LABEL[learning.status]} — หน้านี้จะแสดงข้อมูลเมื่อไฟล์ knowledge-nodes.json / knowledge-edges.json ผ่านการตรวจและนำเข้าแล้ว ระหว่างนี้ใช้ Knowledge Map เดิมเพื่อดูโครงสร้างหลักสูตร`}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
          <div className="flex flex-col gap-4">
            <form method="get" className="grid gap-2 sm:grid-cols-2">
              <Input name="q" defaultValue={sp.q ?? ""} placeholder="ค้นหาแนวคิด ทักษะ…" aria-label="ค้นหา" className="sm:col-span-2" />
              <Select name="type" defaultValue={nodeType} aria-label="ชนิดโหนด">
                <option value="">ทุกชนิด</option>
                {NODE_TYPES.map((t) => (
                  <option key={t} value={t}>{NODE_LABEL[t]}</option>
                ))}
              </Select>
              <Select name="edge" defaultValue={edgeType} aria-label="ชนิดความสัมพันธ์">
                <option value="">ทุกความสัมพันธ์</option>
                {EDGE_TYPES.map((t) => (
                  <option key={t} value={t}>{EDGE_LABEL[t]}</option>
                ))}
              </Select>
              <Select name="discipline" defaultValue={sp.discipline ?? ""} aria-label="ศาสตร์">
                <option value="">ทุกศาสตร์</option>
                {registry.disciplines.map((d) => (
                  <option key={d.id} value={d.id}>{d.titleTh}</option>
                ))}
              </Select>
              <Select name="highlight" defaultValue={highlight} aria-label="ไฮไลต์">
                <option value="">ไม่ไฮไลต์</option>
                <option value="completed">บทที่เรียนจบแล้ว</option>
                <option value="gaps">ช่องว่างความรู้</option>
              </Select>
              <button type="submit" className="h-9 rounded-lg border border-border text-sm text-text hover:border-accent/50 sm:col-span-2">
                กรอง
              </button>
            </form>
            <p className="text-xs text-muted">{nodes.length} โหนด</p>
            <ul className="flex max-h-[70vh] flex-col gap-1.5 overflow-y-auto pr-1">
              {nodes.slice(0, 300).map((n) => {
                const st = nodeState(n.lessonIds);
                const hl = (highlight === "completed" && st === "completed") || (highlight === "gaps" && st === "gap");
                return (
                  <li key={n.nodeKey}>
                    <Link
                      href={qs({ node: n.nodeKey })}
                      aria-current={sp.node === n.nodeKey ? "true" : undefined}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${sp.node === n.nodeKey ? "border-accent/60 bg-accent/10" : hl ? "border-success/50 bg-success/5" : "border-border/70 hover:border-accent/40"}`}
                    >
                      <span className="text-text">{n.label}</span>
                      <span className="flex gap-1">
                        <Badge>{NODE_LABEL[n.type]}</Badge>
                        {n.reviewStatus === "needs_review" ? <Badge tone="warning">รอตรวจ</Badge> : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
            {nodes.length > 300 ? <p className="text-xs text-muted">แสดง 300 โหนดแรก — ใช้ตัวกรองเพื่อจำกัดผลลัพธ์</p> : null}
          </div>

          <div>
            {detail ? (
              <Card>
                <CardHeader title={detail.node.label} description={`${NODE_LABEL[detail.node.type]} · ${detail.node.nodeKey}`} />
                <CardBody className="flex flex-col gap-4 text-sm">
                  {detail.node.description ? <p className="text-text/85">{detail.node.description}</p> : null}
                  <Section title="บทเรียนที่เกี่ยวข้อง · Related Lessons">
                    {detail.node.lessonIds.map((id) => {
                      const l = registry.lessons[id];
                      if (!l) return null;
                      return (
                        <li key={id} className="flex flex-wrap items-center gap-2">
                          <Link href={isReadable(l) ? `/lessons/${id}` : `/curriculum/${l.disciplineId}`} className="text-text hover:text-accent">{l.titleTh}</Link>
                          <Badge tone={progressOf(state, id) === "completed" ? "success" : "neutral"}>{progressOf(state, id) === "completed" ? "เรียนจบ" : progressOf(state, id) === "in_progress" ? "กำลังเรียน" : "ยังไม่เริ่ม"}</Badge>
                          <span className="text-[11px] text-muted">ความเชี่ยวชาญ: {lessonMasteryLabel(masteryOf(state, id).level)}</span>
                        </li>
                      );
                    })}
                  </Section>
                  <Section title="ความรู้ที่ต้องมี · Required Knowledge">
                    {detail.requires.map((r) => <NodeRow key={r.key} href={qs({ node: r.key })} label={r.label} reason={r.reason} />)}
                  </Section>
                  <Section title="การนำไปใช้ · Practical Applications">
                    {detail.appliesTo.map((r) => <NodeRow key={r.key} href={qs({ node: r.key })} label={r.label} reason={r.reason} />)}
                  </Section>
                  <Section title="แนวคิดที่เชื่อมโยง · Connected">
                    {[...detail.connected, ...detail.requiredBy.map((r) => ({ ...r, type: "requires" as const }))].map((r) => (
                      <NodeRow key={`${r.type}:${r.key}`} href={qs({ node: r.key })} label={`${EDGE_LABEL[r.type]} · ${r.label}`} reason={r.reason} />
                    ))}
                  </Section>
                  <Section title="ศาสตร์ที่เชื่อมโยง · Connected Disciplines">
                    {[...new Set(detail.node.lessonIds.map((l) => lessonDiscipline[l]).filter(Boolean))].map((d) => (
                      <li key={d}>{getDiscipline(d!)?.titleTh}</li>
                    ))}
                  </Section>
                  <p className="text-[11px] text-muted">ที่มา: {detail.node.provenance.file} @ {detail.node.provenance.sourceCommit.slice(0, 7)}</p>
                </CardBody>
              </Card>
            ) : (
              <EmptyState title="เลือกโหนดเพื่อดูรายละเอียด" description="ดูคำอธิบาย บทเรียน ความรู้ที่ต้องมี การนำไปใช้ และสถานะความเชี่ยวชาญของคุณ" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children ? [children] : [];
  if (items.length === 0) return null;
  return (
    <div>
      <p className="mb-1.5 text-xs font-medium text-accent">{title}</p>
      <ul className="flex flex-col gap-1.5 text-xs">{children}</ul>
    </div>
  );
}

function NodeRow({ href, label, reason }: { href: string; label: string; reason: string }) {
  return (
    <li>
      <Link href={href} className="text-text hover:text-accent">{label}</Link>
      <span className="text-muted"> — {reason}</span>
    </li>
  );
}
