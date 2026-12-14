import Link from "next/link";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { getDisciplines } from "@/lib/content/registry";
import { PORTFOLIO_CATEGORIES } from "@/lib/domain/constants";
import { createPortfolioItem } from "@/lib/actions/portfolio";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Portfolio" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const STATUS: Record<string, string> = { in_progress: "กำลังทำ", finished: "เสร็จแล้ว", archived: "เก็บถาวร" };

export default async function PortfolioPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const category = one(sp.category);
  const { user, settings } = await getContext();
  const conds: SQL[] = [eq(schema.portfolioItems.userId, user.id)];
  if (category) conds.push(eq(schema.portfolioItems.category, category));
  const items = await getDb().select().from(schema.portfolioItems).where(and(...conds)).orderBy(desc(schema.portfolioItems.updatedAt));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader eyebrow="Portfolio" title="ผลงาน" description="เพลง บทกวี สุนทรพจน์ เรียงความ แผนกลยุทธ์ และกรอบคิดของคุณ — ทุกการแก้ไขถูกเก็บเป็นเวอร์ชัน เพื่อเห็นพัฒนาการ" />
      <div className="mb-6 flex flex-wrap gap-1.5">
        <Link href="/portfolio" className={`rounded-full border px-3 py-1 text-xs ${!category ? "border-accent/60 text-accent" : "border-border text-muted hover:text-text"}`}>
          ทั้งหมด
        </Link>
        {PORTFOLIO_CATEGORIES.map((c) => (
          <Link
            key={c.key}
            href={`/portfolio?category=${c.key}`}
            className={`rounded-full border px-3 py-1 text-xs ${category === c.key ? "border-accent/60 text-accent" : "border-border text-muted hover:text-text"}`}
          >
            {c.labelTh}
          </Link>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {items.length === 0 ? (
            <EmptyState title="ยังไม่มีผลงานในหมวดนี้" description="บันทึกชิ้นงานแรก แม้ยังเป็นร่าง — เวอร์ชันแรกคือจุดเริ่มต้นของการวัดพัฒนาการ" />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((i) => (
                <Link key={i.id} href={`/portfolio/${i.id}`} className="flex flex-col rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
                  <div className="flex items-center gap-2">
                    <Badge tone="accent">{PORTFOLIO_CATEGORIES.find((c) => c.key === i.category)?.labelTh ?? i.category}</Badge>
                    <Badge>{STATUS[i.status] ?? i.status}</Badge>
                  </div>
                  <p className="mt-3 font-serif text-base text-text">{i.title}</p>
                  {i.description ? <p className="mt-1 line-clamp-2 text-xs text-muted">{i.description}</p> : null}
                  <p className="mt-auto pt-3 text-[11px] text-muted">
                    v{i.currentVersion} · {formatDateTime(i.updatedAt, settings.timezone)}
                    {i.selfScore ? ` · ประเมินตนเอง ${i.selfScore}/5` : ""}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
        <Card className="h-fit">
          <CardHeader title="ผลงานใหม่" />
          <CardBody>
            <form action={createPortfolioItem} className="flex flex-col gap-3">
              <Field label="หมวด" htmlFor="category">
                <Select id="category" name="category" defaultValue={category || "song"}>
                  {PORTFOLIO_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>{c.labelTh} · {c.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="ชื่อผลงาน" htmlFor="title">
                <Input id="title" name="title" required maxLength={200} />
              </Field>
              <Field label="คำอธิบาย" htmlFor="description">
                <Input id="description" name="description" maxLength={5000} />
              </Field>
              <Field label="ศาสตร์" htmlFor="disciplineId">
                <Select id="disciplineId" name="disciplineId" defaultValue="">
                  <option value="">—</option>
                  {getDisciplines().map((d) => (
                    <option key={d.id} value={d.id}>{d.titleTh}</option>
                  ))}
                </Select>
              </Field>
              <Field label="แท็ก" htmlFor="tags">
                <Input id="tags" name="tags" maxLength={400} />
              </Field>
              <Field label="เนื้อหาเวอร์ชันแรก" htmlFor="content">
                <Textarea id="content" name="content" rows={8} maxLength={200000} className="font-serif" />
              </Field>
              <SubmitButton>สร้างผลงาน</SubmitButton>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
