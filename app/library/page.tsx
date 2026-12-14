import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDisciplines, registry } from "@/lib/content/registry";
import { normalize } from "@/lib/content/search";
import { EPISTEMIC_TYPES, KNOWLEDGE_CATEGORIES } from "@/lib/domain/constants";
import { createNode } from "@/lib/actions/knowledge";
import { getDb, schema } from "@/lib/server/db";
import { getBookmarkSet } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Knowledge Library" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const catLabel = (k: string) => KNOWLEDGE_CATEGORIES.find((c) => c.key === k)?.labelTh ?? k;

export default async function LibraryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tab = one(sp.tab) === "mine" ? "mine" : "curated";
  const q = normalize(one(sp.q).trim());
  const category = one(sp.category);
  const discipline = one(sp.discipline);
  const epistemic = one(sp.epistemic);
  const { user } = await getContext();
  const bookmarks = await getBookmarkSet(user.id, "concept");

  const concepts = registry.concepts.filter(
    (c) =>
      (!category || c.category === category) &&
      (!discipline || c.disciplines.includes(discipline)) &&
      (!epistemic || c.epistemicType === epistemic) &&
      (!q || normalize(`${c.title} ${c.titleTh} ${c.summary} ${c.tags.join(" ")}`).includes(q)) &&
      (one(sp.saved) !== "1" || bookmarks.has(c.id)),
  );
  const mine =
    tab === "mine"
      ? await getDb().select().from(schema.customKnowledgeNodes).where(eq(schema.customKnowledgeNodes.userId, user.id)).orderBy(desc(schema.customKnowledgeNodes.updatedAt))
      : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Knowledge Library"
        title="คลังความรู้"
        description="แนวคิด หลักการ โมเดลความคิด กรณีศึกษา — แต่ละรายการระบุสถานะทางญาณวิทยา (หลักฐาน ทฤษฎี ปรัชญา คำสอน ฯลฯ) อย่างชัดเจน"
      />
      <div className="mb-6 flex gap-1 border-b border-border">
        {[
          { key: "curated", label: `คลังหลักสูตร (${registry.concepts.length})` },
          { key: "mine", label: "ความรู้ของฉัน" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "curated" ? "/library" : "/library?tab=mine"}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.key ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "curated" ? (
        <>
          <form method="get" className="mb-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
            <Input name="q" defaultValue={one(sp.q)} placeholder="ค้นหา…" className="lg:col-span-2" aria-label="ค้นหา" />
            <Select name="category" defaultValue={category} aria-label="หมวด">
              <option value="">ทุกหมวด</option>
              {KNOWLEDGE_CATEGORIES.map((c) => (
                <option key={c.key} value={c.key}>{c.labelTh}</option>
              ))}
            </Select>
            <Select name="discipline" defaultValue={discipline} aria-label="ศาสตร์">
              <option value="">ทุกศาสตร์</option>
              {getDisciplines().map((d) => (
                <option key={d.id} value={d.id}>{d.titleTh}</option>
              ))}
            </Select>
            <Select name="epistemic" defaultValue={epistemic} aria-label="สถานะทางญาณวิทยา">
              <option value="">ทุกประเภทความรู้</option>
              {EPISTEMIC_TYPES.map((e) => (
                <option key={e.key} value={e.key}>{e.labelTh}</option>
              ))}
            </Select>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-xs text-muted">
                <input type="checkbox" name="saved" value="1" defaultChecked={one(sp.saved) === "1"} className="accent-[var(--accent)]" /> บุ๊กมาร์ก
              </label>
              <Button type="submit" size="md">กรอง</Button>
            </div>
          </form>
          {concepts.length === 0 ? (
            <EmptyState title="ไม่พบรายการ" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {concepts.map((c) => (
                <Link key={c.id} href={`/library/${c.id}`} className="flex flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="accent">{catLabel(c.category)}</Badge>
                    <Badge>{EPISTEMIC_TYPES.find((e) => e.key === c.epistemicType)?.labelTh}</Badge>
                    {bookmarks.has(c.id) ? <Badge tone="warning">บุ๊กมาร์ก</Badge> : null}
                  </div>
                  <p className="mt-3 font-serif text-base text-text">{c.titleTh}</p>
                  <p className="text-xs text-muted">{c.title}</p>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">{c.summary}</p>
                </Link>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="flex flex-col gap-3 lg:col-span-2">
            {mine.length === 0 ? (
              <EmptyState title="ยังไม่มีความรู้ของคุณเอง" description="บันทึกข้อค้นพบ หลักการ หรือโมเดลความคิดของคุณ แล้วเชื่อมโยงกับบทเรียนและแนวคิดในคลัง" />
            ) : (
              mine.map((n) => (
                <Link key={n.id} href={`/library/custom/${n.id}`} className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
                  <Badge tone="accent">{catLabel(n.category)}</Badge>
                  <p className="mt-2 font-serif text-base text-text">{n.label}</p>
                  {n.summary ? <p className="mt-1 line-clamp-2 text-xs text-muted">{n.summary}</p> : null}
                </Link>
              ))
            )}
          </div>
          <Card className="h-fit">
            <CardHeader title="เพิ่มความรู้ของฉัน" />
            <CardBody>
              <form action={createNode} className="flex flex-col gap-3">
                <Field label="ชื่อ" htmlFor="label">
                  <Input id="label" name="label" required maxLength={200} />
                </Field>
                <Field label="หมวด" htmlFor="category">
                  <Select id="category" name="category" defaultValue="personal_insight">
                    {KNOWLEDGE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.labelTh}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="ศาสตร์" htmlFor="disciplineId">
                  <Select id="disciplineId" name="disciplineId" defaultValue="">
                    <option value="">—</option>
                    {getDisciplines().map((d) => (
                      <option key={d.id} value={d.id}>{d.titleTh}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="สรุปสั้น" htmlFor="summary">
                  <Textarea id="summary" name="summary" rows={2} maxLength={2000} />
                </Field>
                <Field label="รายละเอียด (Markdown)" htmlFor="body">
                  <Textarea id="body" name="body" rows={5} />
                </Field>
                <Field label="แท็ก" htmlFor="tags">
                  <Input id="tags" name="tags" maxLength={400} />
                </Field>
                <SubmitButton>เพิ่ม</SubmitButton>
              </form>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
