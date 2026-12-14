import Link from "next/link";
import { and, eq, or } from "drizzle-orm";
import { getConcept, getDiscipline, getLesson, getDisciplines, publishedLessons, registry } from "@/lib/content/registry";
import { RELATION_TYPES } from "@/lib/domain/constants";
import { createEdge, deleteEdge } from "@/lib/actions/knowledge";
import { getDb, schema } from "@/lib/server/db";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/form";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export async function refLabel(ref: string, customNames: Map<string, string>): Promise<{ label: string; href: string | null }> {
  const [kind, ...rest] = ref.split(":");
  const id = rest.join(":");
  if (kind === "lesson") {
    const l = getLesson(id);
    return { label: l?.titleTh ?? id, href: l ? `/lessons/${id}` : null };
  }
  if (kind === "concept") return { label: getConcept(id)?.titleTh ?? id, href: `/library/${id}` };
  if (kind === "discipline") return { label: getDiscipline(id)?.titleTh ?? id, href: `/curriculum/${id}` };
  if (kind === "custom") return { label: customNames.get(id) ?? "(ลบแล้ว)", href: `/library/custom/${id}` };
  return { label: ref, href: null };
}

/** Lists the user's links touching `nodeRef` and offers a form to add one. */
export async function EdgesPanel({ userId, nodeRef, returnTo }: { userId: string; nodeRef: string; returnTo: string }) {
  const db = getDb();
  const [edges, nodes] = await Promise.all([
    db
      .select()
      .from(schema.customKnowledgeEdges)
      .where(
        and(
          eq(schema.customKnowledgeEdges.userId, userId),
          or(eq(schema.customKnowledgeEdges.sourceRef, nodeRef), eq(schema.customKnowledgeEdges.targetRef, nodeRef)),
        ),
      ),
    db.select({ id: schema.customKnowledgeNodes.id, label: schema.customKnowledgeNodes.label }).from(schema.customKnowledgeNodes).where(eq(schema.customKnowledgeNodes.userId, userId)),
  ]);
  const names = new Map(nodes.map((n) => [n.id, n.label]));
  const rows = await Promise.all(
    edges.map(async (e) => {
      const other = e.sourceRef === nodeRef ? e.targetRef : e.sourceRef;
      return { edge: e, other: await refLabel(other, names), outgoing: e.sourceRef === nodeRef };
    }),
  );

  return (
    <div className="flex flex-col gap-3">
      {rows.length === 0 ? <p className="text-xs text-muted">ยังไม่มีความเชื่อมโยงที่คุณสร้าง</p> : null}
      {rows.map(({ edge, other, outgoing }) => (
        <div key={edge.id} className="flex items-center justify-between gap-2 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <Badge>{RELATION_TYPES.find((r) => r.key === edge.relation)?.label.split(" · ")[1] ?? edge.relation}</Badge>
            <span className="text-xs text-muted">{outgoing ? "→" : "←"}</span>
            {other.href ? (
              <Link href={other.href} className="truncate text-text hover:text-accent">{other.label}</Link>
            ) : (
              <span className="truncate text-text">{other.label}</span>
            )}
            {edge.note ? <span className="truncate text-xs text-muted">— {edge.note}</span> : null}
          </span>
          <form action={deleteEdge}>
            <input type="hidden" name="id" value={edge.id} />
            <ConfirmSubmit message="ลบความเชื่อมโยงนี้?">ลบ</ConfirmSubmit>
          </form>
        </div>
      ))}
      <form action={createEdge} className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-6">
        <input type="hidden" name="sourceRef" value={nodeRef} />
        <input type="hidden" name="returnTo" value={returnTo} />
        <Select name="relation" defaultValue="related" className="sm:col-span-2" aria-label="ความสัมพันธ์">
          {RELATION_TYPES.map((r) => (
            <option key={r.key} value={r.key}>{r.label}</option>
          ))}
        </Select>
        <Select name="targetRef" required defaultValue="" className="sm:col-span-4" aria-label="เชื่อมกับ">
          <option value="" disabled>เชื่อมกับ…</option>
          {nodes.length > 0 ? (
            <optgroup label="โหนดของฉัน">
              {nodes.map((n) => (
                <option key={n.id} value={`custom:${n.id}`}>{n.label}</option>
              ))}
            </optgroup>
          ) : null}
          <optgroup label="แนวคิดในคลัง">
            {registry.concepts.map((c) => (
              <option key={c.id} value={`concept:${c.id}`}>{c.titleTh}</option>
            ))}
          </optgroup>
          <optgroup label="บทเรียน">
            {publishedLessons().map((l) => (
              <option key={l.id} value={`lesson:${l.id}`}>{l.titleTh}</option>
            ))}
          </optgroup>
          <optgroup label="ศาสตร์">
            {getDisciplines().map((d) => (
              <option key={d.id} value={`discipline:${d.id}`}>{d.titleTh}</option>
            ))}
          </optgroup>
        </Select>
        <Input name="note" maxLength={1000} placeholder="หมายเหตุ (ไม่บังคับ)" className="sm:col-span-4" aria-label="หมายเหตุ" />
        <div className="sm:col-span-2">
          <SubmitButton size="sm" variant="secondary" className="w-full">เชื่อมโยง</SubmitButton>
        </div>
      </form>
    </div>
  );
}
