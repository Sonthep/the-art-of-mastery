import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getDiscipline, getDisciplines } from "@/lib/content/registry";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { KNOWLEDGE_CATEGORIES } from "@/lib/domain/constants";
import { deleteNode, updateNode } from "@/lib/actions/knowledge";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader, Prose } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { EdgesPanel } from "@/components/knowledge/edges";

export default async function CustomNodePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getContext();
  const node = await getDb().query.customKnowledgeNodes.findFirst({
    where: and(eq(schema.customKnowledgeNodes.id, id), eq(schema.customKnowledgeNodes.userId, user.id)),
  });
  if (!node) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/library?tab=mine" className="hover:text-text">ความรู้ของฉัน</Link> / {node.label}
      </nav>
      <PageHeader eyebrow={KNOWLEDGE_CATEGORIES.find((c) => c.key === node.category)?.labelTh} title={node.label} description={node.summary ?? undefined} />
      <div className="mb-6 flex flex-wrap gap-2">
        {node.disciplineId ? <Badge tone="info">{getDiscipline(node.disciplineId)?.titleTh}</Badge> : null}
        {parseJsonArray(node.tags).map((t) => (
          <Badge key={t}>#{t}</Badge>
        ))}
      </div>
      <div className="flex flex-col gap-6">
        {node.body ? (
          <Card>
            <CardBody>
              <Prose html={renderUserMarkdown(node.body)} />
            </CardBody>
          </Card>
        ) : null}
        <Card>
          <CardHeader title="ความเชื่อมโยง" />
          <CardBody>
            <EdgesPanel userId={user.id} nodeRef={`custom:${node.id}`} returnTo={`/library/custom/${node.id}`} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="แก้ไข" />
          <CardBody>
            <form action={updateNode} className="flex flex-col gap-3">
              <input type="hidden" name="id" value={node.id} />
              <Field label="ชื่อ" htmlFor="label">
                <Input id="label" name="label" required maxLength={200} defaultValue={node.label} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="หมวด" htmlFor="category">
                  <Select id="category" name="category" defaultValue={node.category}>
                    {KNOWLEDGE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.labelTh}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="ศาสตร์" htmlFor="disciplineId">
                  <Select id="disciplineId" name="disciplineId" defaultValue={node.disciplineId ?? ""}>
                    <option value="">—</option>
                    {getDisciplines().map((d) => (
                      <option key={d.id} value={d.id}>{d.titleTh}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <Field label="สรุปสั้น" htmlFor="summary">
                <Textarea id="summary" name="summary" rows={2} maxLength={2000} defaultValue={node.summary ?? ""} />
              </Field>
              <Field label="รายละเอียด (Markdown)" htmlFor="body">
                <Textarea id="body" name="body" rows={8} defaultValue={node.body ?? ""} />
              </Field>
              <Field label="แท็ก" htmlFor="tags">
                <Input id="tags" name="tags" maxLength={400} defaultValue={parseJsonArray(node.tags).join(", ")} />
              </Field>
              <div>
                <SubmitButton size="sm">บันทึก</SubmitButton>
              </div>
            </form>
            <form action={deleteNode} className="mt-3 flex justify-end">
              <input type="hidden" name="id" value={node.id} />
              <ConfirmSubmit message="ลบความรู้นี้และความเชื่อมโยงทั้งหมด?">ลบ</ConfirmSubmit>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
