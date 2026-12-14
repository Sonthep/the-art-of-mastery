import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getDisciplines } from "@/lib/content/registry";
import { PORTFOLIO_CATEGORIES } from "@/lib/domain/constants";
import { addPortfolioVersion, deletePortfolioItem, updatePortfolioItem } from "@/lib/actions/portfolio";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function PortfolioItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, settings } = await getContext();
  const db = getDb();
  const item = await db.query.portfolioItems.findFirst({
    where: and(eq(schema.portfolioItems.id, id), eq(schema.portfolioItems.userId, user.id)),
  });
  if (!item) notFound();
  const versions = await db
    .select()
    .from(schema.portfolioVersions)
    .where(eq(schema.portfolioVersions.itemId, item.id))
    .orderBy(desc(schema.portfolioVersions.versionNumber));
  const requested = Number(typeof sp.v === "string" ? sp.v : NaN);
  const shown = versions.find((v) => v.versionNumber === requested) ?? versions[0];
  const latest = versions[0];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/portfolio" className="hover:text-text">ผลงาน</Link> / {item.title}
      </nav>
      <PageHeader
        eyebrow={PORTFOLIO_CATEGORIES.find((c) => c.key === item.category)?.labelTh ?? item.category}
        title={item.title}
        description={item.description ?? undefined}
      />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader
              title={shown ? `เวอร์ชัน ${shown.versionNumber}${shown.versionNumber === latest?.versionNumber ? " (ล่าสุด)" : ""}` : "ยังไม่มีเวอร์ชัน"}
              description={shown ? `${formatDateTime(shown.createdAt, settings.timezone)}${shown.changeNote ? ` · ${shown.changeNote}` : ""}` : undefined}
            />
            <CardBody>
              <pre className="whitespace-pre-wrap font-serif text-[15px] leading-relaxed text-text">{shown?.content || "—"}</pre>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="บันทึกเวอร์ชันใหม่" description="แก้จากเวอร์ชันล่าสุด แล้วบันทึกว่าเปลี่ยนอะไรและเพราะอะไร" />
            <CardBody>
              <form action={addPortfolioVersion} className="flex flex-col gap-3">
                <input type="hidden" name="itemId" value={item.id} />
                <Textarea name="content" rows={14} maxLength={200000} defaultValue={latest?.content ?? ""} className="font-serif text-[15px]" aria-label="เนื้อหา" />
                <Field label="บันทึกการเปลี่ยนแปลง" htmlFor="changeNote">
                  <Input id="changeNote" name="changeNote" maxLength={1000} placeholder="เช่น เขียน bridge ใหม่ให้เปลี่ยนมุมมอง" />
                </Field>
                <div>
                  <SubmitButton>บันทึกเป็น v{item.currentVersion + 1}</SubmitButton>
                </div>
              </form>
            </CardBody>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title={`ประวัติเวอร์ชัน (${versions.length})`} />
            <CardBody className="flex flex-col gap-1">
              {versions.map((v) => (
                <Link
                  key={v.id}
                  href={`/portfolio/${item.id}?v=${v.versionNumber}`}
                  className={`rounded px-2 py-1.5 text-xs ${v.id === shown?.id ? "bg-elevated text-text" : "text-muted hover:bg-elevated"}`}
                >
                  v{v.versionNumber} · {formatDateTime(v.createdAt, settings.timezone)}
                  {v.changeNote ? <span className="block truncate text-[11px] text-muted">{v.changeNote}</span> : null}
                </Link>
              ))}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="รายละเอียดและประเมินตนเอง" />
            <CardBody>
              <form action={updatePortfolioItem} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={item.id} />
                <Field label="ชื่อ" htmlFor="title">
                  <Input id="title" name="title" required maxLength={200} defaultValue={item.title} />
                </Field>
                <Field label="คำอธิบาย" htmlFor="description">
                  <Input id="description" name="description" maxLength={5000} defaultValue={item.description ?? ""} />
                </Field>
                <Field label="สถานะ" htmlFor="status">
                  <Select id="status" name="status" defaultValue={item.status}>
                    <option value="in_progress">กำลังทำ</option>
                    <option value="finished">เสร็จแล้ว</option>
                    <option value="archived">เก็บถาวร</option>
                  </Select>
                </Field>
                <Field label="ศาสตร์" htmlFor="disciplineId">
                  <Select id="disciplineId" name="disciplineId" defaultValue={item.disciplineId ?? ""}>
                    <option value="">—</option>
                    {getDisciplines().map((d) => (
                      <option key={d.id} value={d.id}>{d.titleTh}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="คะแนนประเมินตนเอง" htmlFor="selfScore">
                  <Select id="selfScore" name="selfScore" defaultValue={item.selfScore ? String(item.selfScore) : ""}>
                    <option value="">—</option>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </Select>
                </Field>
                <Field label="ประเมินตนเอง" htmlFor="selfAssessment">
                  <Textarea id="selfAssessment" name="selfAssessment" rows={3} defaultValue={item.selfAssessment ?? ""} />
                </Field>
                <Field label="หมายเหตุ" htmlFor="notes">
                  <Textarea id="notes" name="notes" rows={2} defaultValue={item.notes ?? ""} />
                </Field>
                <Field label="แท็ก" htmlFor="tags">
                  <Input id="tags" name="tags" maxLength={400} defaultValue={parseJsonArray(item.tags).join(", ")} />
                </Field>
                <div>
                  <SubmitButton size="sm" variant="secondary">บันทึก</SubmitButton>
                </div>
              </form>
              <div className="mt-3 flex flex-wrap gap-1">
                {parseJsonArray(item.tags).map((t) => (
                  <Badge key={t}>#{t}</Badge>
                ))}
              </div>
              <form action={deletePortfolioItem} className="mt-4 flex justify-end">
                <input type="hidden" name="id" value={item.id} />
                <ConfirmSubmit message="ลบผลงานนี้และทุกเวอร์ชัน?">ลบผลงาน</ConfirmSubmit>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
