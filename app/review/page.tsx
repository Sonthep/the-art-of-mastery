import Link from "next/link";
import { and, asc, eq, gt, lte, sql } from "drizzle-orm";
import { getDisciplines, registry } from "@/lib/content/registry";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { createCard, deleteCard, toggleSuspend, updateCard } from "@/lib/actions/review";
import { addDays, formatDate } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, PageHeader, Stat } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { ReviewSession } from "@/components/review/review-session";

export const metadata = { title: "Review" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ReviewPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const tab = one(sp.tab) === "manage" ? "manage" : "review";
  const { user, settings, today } = await getContext();
  const db = getDb();

  const [due, stats, upcoming] = await Promise.all([
    db
      .select()
      .from(schema.reviewCards)
      .where(and(eq(schema.reviewCards.userId, user.id), eq(schema.reviewCards.suspended, false), lte(schema.reviewCards.dueDate, today)))
      .orderBy(asc(schema.reviewCards.dueDate), asc(schema.reviewCards.createdAt))
      .limit(100),
    db
      .select({
        total: sql<number>`count(*)`,
        suspended: sql<number>`sum(case when ${schema.reviewCards.suspended} then 1 else 0 end)`,
        mature: sql<number>`sum(case when ${schema.reviewCards.intervalDays} >= 30 then 1 else 0 end)`,
      })
      .from(schema.reviewCards)
      .where(eq(schema.reviewCards.userId, user.id)),
    db
      .select({ d: schema.reviewCards.dueDate, n: sql<number>`count(*)` })
      .from(schema.reviewCards)
      .where(
        and(
          eq(schema.reviewCards.userId, user.id),
          eq(schema.reviewCards.suspended, false),
          gt(schema.reviewCards.dueDate, today),
          lte(schema.reviewCards.dueDate, addDays(today, 7)),
        ),
      )
      .groupBy(schema.reviewCards.dueDate)
      .orderBy(asc(schema.reviewCards.dueDate)),
  ]);
  const s = stats[0];

  const sourceLabel = (lessonId: string | null, disciplineId: string | null) =>
    lessonId ? (registry.lessons[lessonId]?.titleTh ?? null) : disciplineId ? (registry.disciplines.find((d) => d.id === disciplineId)?.titleTh ?? null) : null;

  const allCards =
    tab === "manage"
      ? await db.select().from(schema.reviewCards).where(eq(schema.reviewCards.userId, user.id)).orderBy(asc(schema.reviewCards.dueDate)).limit(500)
      : [];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Spaced Repetition"
        title="ทบทวนแบบเว้นระยะ"
        description="ตารางเวลากำหนดแน่นอน (deterministic): ลืม → กลับขั้นแรก · ยาก → อยู่ขั้นเดิม · จำได้ → ขึ้นหนึ่งขั้น · ง่าย → ขึ้นสองขั้น"
      />
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="ถึงกำหนดวันนี้" value={due.length} />
        <Stat label="การ์ดทั้งหมด" value={Number(s?.total ?? 0)} />
        <Stat label="ระยะ ≥ 30 วัน" value={Number(s?.mature ?? 0)} hint="ความจำระยะยาว" />
        <Stat label="7 วันข้างหน้า" value={upcoming.reduce((a, u) => a + Number(u.n), 0)} />
      </div>

      <div className="mb-6 flex gap-1 border-b border-border">
        {[
          { key: "review", label: "ทบทวน" },
          { key: "manage", label: "จัดการการ์ด" },
        ].map((t) => (
          <Link
            key={t.key}
            href={t.key === "review" ? "/review" : "/review?tab=manage"}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === t.key ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {tab === "review" ? (
        due.length === 0 ? (
          <EmptyState
            title="ไม่มีการ์ดถึงกำหนดวันนี้"
            description={
              upcoming.length > 0
                ? `ถัดไป: ${upcoming.map((u) => `${formatDate(u.d)} (${u.n})`).join(" · ")}`
                : "เพิ่มการ์ดจากคำถามทบทวนท้ายบทเรียน หรือสร้างการ์ดเองในแท็บจัดการ"
            }
          />
        ) : (
          <ReviewSession
            intervals={settings.reviewIntervals}
            cards={due.map((c) => ({
              id: c.id,
              prompt: c.prompt,
              answer: c.answer,
              stepIndex: c.stepIndex,
              intervalDays: c.intervalDays,
              reviewCount: c.reviewCount,
              lapses: c.lapses,
              source: sourceLabel(c.lessonId, c.disciplineId),
            }))}
          />
        )
      ) : (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader title="สร้างการ์ดใหม่" description="การ์ดที่สร้างเองถึงกำหนดทันที" />
            <CardBody>
              <form action={createCard} className="flex flex-col gap-3">
                <Field label="คำถาม" htmlFor="prompt">
                  <Textarea id="prompt" name="prompt" required rows={2} maxLength={2000} />
                </Field>
                <Field label="คำตอบ" htmlFor="answer">
                  <Textarea id="answer" name="answer" rows={3} maxLength={10000} />
                </Field>
                <Field label="ศาสตร์" htmlFor="disciplineId">
                  <Select id="disciplineId" name="disciplineId" defaultValue="">
                    <option value="">— ไม่ระบุ —</option>
                    {getDisciplines().map((d) => (
                      <option key={d.id} value={d.id}>{d.titleTh}</option>
                    ))}
                  </Select>
                </Field>
                <div>
                  <SubmitButton size="sm">เพิ่มการ์ด</SubmitButton>
                </div>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={`การ์ดทั้งหมด (${allCards.length})`} />
            <CardBody className="flex flex-col gap-2">
              {allCards.length === 0 ? <p className="text-xs text-muted">ยังไม่มีการ์ด</p> : null}
              {allCards.map((c) => (
                <details key={c.id} className="rounded-lg border border-border px-4 py-3">
                  <summary className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                    <span className="line-clamp-1 flex-1 text-text">{c.prompt}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
                      {c.suspended ? <Badge tone="warning">พัก</Badge> : null}
                      ครบกำหนด {formatDate(c.dueDate)} · ระยะ {c.intervalDays} วัน · ทบทวน {c.reviewCount} · ลืม {c.lapses}
                    </span>
                  </summary>
                  <form action={updateCard} className="mt-3 flex flex-col gap-2">
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="disciplineId" value={c.disciplineId ?? ""} />
                    <Textarea name="prompt" defaultValue={c.prompt} rows={2} required maxLength={2000} aria-label="คำถาม" />
                    <Textarea name="answer" defaultValue={c.answer ?? ""} rows={3} maxLength={10000} aria-label="คำตอบ" />
                    <div>
                      <SubmitButton size="sm" variant="secondary">บันทึก</SubmitButton>
                    </div>
                  </form>
                  <div className="mt-2 flex justify-end gap-2">
                    <form action={toggleSuspend}>
                      <input type="hidden" name="id" value={c.id} />
                      <Button type="submit" size="sm" variant="ghost">{c.suspended ? "กลับมาทบทวน" : "พักการ์ด"}</Button>
                    </form>
                    <form action={deleteCard}>
                      <input type="hidden" name="id" value={c.id} />
                      <ConfirmSubmit message="ลบการ์ดนี้และประวัติการทบทวน?">ลบ</ConfirmSubmit>
                    </form>
                  </div>
                </details>
              ))}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
