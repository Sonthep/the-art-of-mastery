import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import { lessonsOf, registry } from "@/lib/content/registry";
import { normalize } from "@/lib/content/search";
import {
  READING_STATUSES,
  READING_STATUS_LABELS,
  REFERENCE_SOURCE_TYPES,
  VERIFICATION_LABELS,
  VERIFICATION_STATUSES,
} from "@/lib/domain/constants";
import { createReference, deleteReference, updateReference } from "@/lib/actions/knowledge";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { Badge, VerificationBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "References" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const sourceLabel = (k: string) => REFERENCE_SOURCE_TYPES.find((s) => s.key === k)?.label ?? k;

type RefRow = typeof schema.personalReferences.$inferSelect;

function ReferenceFields({ r }: { r?: RefRow }) {
  return (
    <>
      <Field label="ชื่อเรื่อง" className="sm:col-span-2">
        <Input name="title" required maxLength={300} defaultValue={r?.title ?? ""} />
      </Field>
      <Field label="ผู้แต่ง">
        <Input name="author" maxLength={300} defaultValue={r?.author ?? ""} />
      </Field>
      <Field label="ปี">
        <Input name="publicationYear" type="number" min={-3000} max={2100} defaultValue={r?.publicationYear ?? ""} />
      </Field>
      <Field label="ประเภทแหล่ง">
        <Select name="sourceType" defaultValue={r?.sourceType ?? "book"}>
          {REFERENCE_SOURCE_TYPES.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </Select>
      </Field>
      <Field label="สถานะการตรวจสอบ" hint="ตรวจสอบแล้ว = คุณเปิดดูแหล่งต้นฉบับจริงแล้ว">
        <Select name="verificationStatus" defaultValue={r?.verificationStatus ?? "unverified"}>
          {VERIFICATION_STATUSES.map((s) => (
            <option key={s} value={s}>{VERIFICATION_LABELS[s]}</option>
          ))}
        </Select>
      </Field>
      <Field label="URL">
        <Input name="url" type="url" maxLength={2000} defaultValue={r?.url ?? ""} placeholder="https://" />
      </Field>
      <Field label="DOI">
        <Input name="doi" maxLength={200} defaultValue={r?.doi ?? ""} />
      </Field>
      <Field label="ISBN">
        <Input name="isbn" maxLength={40} defaultValue={r?.isbn ?? ""} />
      </Field>
      <Field label="สถานะการอ่าน">
        <Select name="readingStatus" defaultValue={r?.readingStatus ?? "to_read"}>
          {READING_STATUSES.map((s) => (
            <option key={s} value={s}>{READING_STATUS_LABELS[s]}</option>
          ))}
        </Select>
      </Field>
      <Field label="บทเรียนที่เกี่ยวข้อง (ID คั่นด้วยจุลภาค)" className="sm:col-span-2">
        <Input name="relatedLessons" defaultValue={r ? parseJsonArray(r.relatedLessons).join(", ") : ""} />
      </Field>
      <Field label="บันทึก" className="sm:col-span-2">
        <Textarea name="notes" rows={3} defaultValue={r?.notes ?? ""} />
      </Field>
    </>
  );
}

export default async function ReferencesPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tab = one(sp.tab) === "mine" ? "mine" : "curated";
  const q = normalize(one(sp.q).trim());
  const status = one(sp.status);
  const { user } = await getContext();

  const citedBy = (refId: string) => lessonsOf((l) => l.references.includes(refId));
  const curated = registry.references.filter(
    (r) =>
      (!status || r.verificationStatus === status) &&
      (!q || normalize(`${r.title} ${r.author ?? ""} ${r.year ?? ""}`).includes(q)),
  );
  const mine =
    tab === "mine"
      ? await getDb().select().from(schema.personalReferences).where(eq(schema.personalReferences.userId, user.id)).orderBy(desc(schema.personalReferences.updatedAt))
      : [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Reference Library"
        title="แหล่งอ้างอิง"
        description="แหล่งอ้างอิงทุกรายการแสดงสถานะการตรวจสอบตามจริง ไม่มีการแต่งรายการอ้างอิงขึ้นมา — รายการที่ยังไม่ตรวจสอบต้องเปิดดูต้นฉบับก่อนนำไปอ้างต่อ"
      />
      <div className="mb-6 flex gap-1 border-b border-border">
        {[
          { key: "curated", label: `ของหลักสูตร (${registry.references.length})` },
          { key: "mine", label: "ของฉัน" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "curated" ? "/references" : "/references?tab=mine"}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.key ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "curated" ? (
        <>
          <form method="get" className="mb-4 flex flex-wrap gap-2">
            <Input name="q" defaultValue={one(sp.q)} placeholder="ค้นหาชื่อ ผู้แต่ง ปี…" className="max-w-sm" aria-label="ค้นหา" />
            <Select name="status" defaultValue={status} className="w-56" aria-label="สถานะ">
              <option value="">ทุกสถานะ</option>
              {VERIFICATION_STATUSES.map((s) => (
                <option key={s} value={s}>{VERIFICATION_LABELS[s]}</option>
              ))}
            </Select>
            <Button type="submit">กรอง</Button>
          </form>
          <Notice tone="warning">
            สถานะ: <strong>ตรวจสอบแล้ว</strong> = มนุษย์ตรวจกับต้นฉบับแล้ว · <strong>ยังไม่ตรวจสอบ</strong> = ข้อมูลจากความรู้ของผู้เขียน ยังไม่ได้ตรวจ ·{" "}
            <strong>ต้องตรวจสอบ</strong> = มีรายละเอียดที่ไม่แน่ใจ (เช่น ปี ฉบับพิมพ์ DOI)
          </Notice>
          <ul className="mt-4 flex flex-col gap-2">
            {curated.map((r) => {
              const lessons = citedBy(r.id);
              return (
                <li key={r.id} className="rounded-xl border border-border bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-text">{r.title}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {[r.author, r.year, sourceLabel(r.sourceType)].filter(Boolean).join(" · ")}
                        {r.doi ? ` · doi:${r.doi}` : ""}
                        {r.isbn ? ` · ISBN ${r.isbn}` : ""}
                      </p>
                      {r.note ? <p className="mt-1 text-xs text-muted/80">{r.note}</p> : null}
                    </div>
                    <div className="flex items-center gap-2">
                      {r.url ? (
                        <a href={r.url} target="_blank" rel="noopener noreferrer nofollow" className="text-muted hover:text-accent" aria-label="เปิดลิงก์">
                          <ExternalLink className="size-4" />
                        </a>
                      ) : null}
                      <VerificationBadge status={r.verificationStatus} />
                    </div>
                  </div>
                  {lessons.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {lessons.map((l) => (
                        <Link key={l.id} href={`/lessons/${l.id}`}>
                          <Badge tone="accent">{l.titleTh}</Badge>
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="เพิ่มแหล่งอ้างอิงของฉัน" />
            <CardBody>
              <form action={createReference} className="grid gap-3 sm:grid-cols-2">
                <ReferenceFields />
                <div className="sm:col-span-2">
                  <SubmitButton>เพิ่ม</SubmitButton>
                </div>
              </form>
            </CardBody>
          </Card>
          {mine.map((r) => (
            <details key={r.id} className="rounded-xl border border-border bg-surface p-4">
              <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-text">
                  {r.title}
                  <span className="ml-2 text-xs text-muted">{[r.author, r.publicationYear].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="flex gap-2">
                  <Badge>{READING_STATUS_LABELS[r.readingStatus as keyof typeof READING_STATUS_LABELS] ?? r.readingStatus}</Badge>
                  <VerificationBadge status={r.verificationStatus} />
                </span>
              </summary>
              <form action={updateReference} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={r.id} />
                <ReferenceFields r={r} />
                <div className="sm:col-span-2">
                  <SubmitButton size="sm" variant="secondary">บันทึก</SubmitButton>
                </div>
              </form>
              <form action={deleteReference} className="mt-2 flex justify-end">
                <input type="hidden" name="id" value={r.id} />
                <ConfirmSubmit message="ลบแหล่งอ้างอิงนี้?">ลบ</ConfirmSubmit>
              </form>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
