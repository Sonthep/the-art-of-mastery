import Link from "next/link";
import { ArrowDown, ArrowUp, CheckCircle2, ChevronLeft, ChevronRight, Circle, Play } from "lucide-react";
import { publishedLessons, registry } from "@/lib/content/registry";
import { TRAINING_TYPES, trainingTypeLabel } from "@/lib/domain/constants";
import { planTotals } from "@/lib/domain/planner";
import { getContext } from "@/lib/server/user-settings";
import { getPlanForDate, getTemplates, isConfiguredRestDay, suggestedTemplate } from "@/lib/server/planner";
import { getTrainingMinutesByDay } from "@/lib/server/data";
import {
  addPlanItem,
  createPlan,
  deletePlan,
  deletePlanItem,
  movePlanItem,
  saveAsTemplate,
  togglePlanItem,
  updatePlan,
  updateTemplateRecurrence,
} from "@/lib/actions/planner";
import { WEEKDAYS, addDays, formatDate, formatMinutes, isYmd } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { EmptyState, Notice, PageHeader, ProgressBar, Stat } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Daily Planner" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const RECURRENCE_LABEL: Record<string, string> = {
  none: "ไม่ทำซ้ำ",
  daily: "ทุกวัน",
  weekdays: "วันจันทร์–ศุกร์",
  custom: "เลือกวันเอง",
};

export default async function PlannerPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, settings, today } = await getContext();
  const date = isYmd(one(sp.date)) ? one(sp.date) : today;
  const [plan, templates, minutes] = await Promise.all([
    getPlanForDate(user.id, date),
    getTemplates(user.id),
    getTrainingMinutesByDay(user.id, date, date),
  ]);
  const suggestion = suggestedTemplate(templates, date);
  const restConfigured = isConfiguredRestDay(settings, date);
  const totals = plan ? planTotals(plan.items) : null;
  const lessons = publishedLessons();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Daily Planner"
        title={formatDate(date)}
        description={date === today ? "แผนการฝึกวันนี้" : date < today ? "แผนย้อนหลัง" : "แผนล่วงหน้า"}
        actions={
          <div className="flex items-center gap-1">
            <Link href={`/planner?date=${addDays(date, -1)}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label="วันก่อนหน้า">
              <ChevronLeft />
            </Link>
            <Link href="/planner" className={buttonVariants({ variant: "outline", size: "md" })}>
              วันนี้
            </Link>
            <Link href={`/planner?date=${addDays(date, 1)}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label="วันถัดไป">
              <ChevronRight />
            </Link>
          </div>
        }
      />

      {!plan ? (
        <Card>
          <CardBody className="flex flex-col gap-4">
            {restConfigured ? <Notice tone="info">วันนี้ตรงกับวันพักที่ตั้งไว้ใน Settings</Notice> : null}
            <p className="text-sm text-text">ยังไม่มีแผนสำหรับวันนี้ — เลือกวิธีสร้าง</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <form action={createPlan} className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <input type="hidden" name="date" value={date} />
                <p className="text-sm font-medium text-text">เทมเพลตเริ่มต้น</p>
                <p className="flex-1 text-xs text-muted">
                  {settings.trainingTemplate.map((t) => `${trainingTypeLabel(t.category).split(" · ")[0]} ${t.minutes}`).join(" · ")} นาที
                </p>
                <SubmitButton size="sm">ใช้เทมเพลตนี้</SubmitButton>
              </form>
              {templates.length > 0 ? (
                <form action={createPlan} className="flex flex-col gap-2 rounded-lg border border-border p-4">
                  <input type="hidden" name="date" value={date} />
                  <p className="text-sm font-medium text-text">เทมเพลตของฉัน</p>
                  <Select name="templateId" defaultValue={suggestion?.id ?? templates[0]!.id} aria-label="เทมเพลต">
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({RECURRENCE_LABEL[t.recurrence]})
                      </option>
                    ))}
                  </Select>
                  {suggestion ? <p className="text-[11px] text-accent">แนะนำ: “{suggestion.title}” ตรงกับวันนี้</p> : null}
                  <SubmitButton size="sm">สร้างจากเทมเพลต</SubmitButton>
                </form>
              ) : null}
              <form action={createPlan} className="flex flex-col gap-2 rounded-lg border border-border p-4">
                <input type="hidden" name="date" value={date} />
                <input type="hidden" name="restDay" value="on" />
                <p className="text-sm font-medium text-text">วันพัก</p>
                <p className="flex-1 text-xs text-muted">การพักฟื้นเป็นส่วนหนึ่งของการฝึกที่ยั่งยืน</p>
                <SubmitButton size="sm" variant="secondary">ตั้งเป็นวันพัก</SubmitButton>
              </form>
            </div>
          </CardBody>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="วางแผน" value={formatMinutes(totals!.planned)} />
            <Stat label="ทำแล้ว (รายการ)" value={`${totals!.completedCount}/${totals!.total}`} />
            <Stat label="เวลาตามแผนที่ทำ" value={formatMinutes(totals!.actual)} />
            <Stat label="เวลาฝึกที่บันทึก" value={formatMinutes(minutes.get(date) ?? 0)} hint="จากเซสชันใน Training Ground" />
          </div>

          <Card>
            <CardHeader
              title={plan.title}
              description={plan.isRestDay ? "วันพัก" : `เป้าหมาย ${formatMinutes(plan.targetMinutes)}`}
              action={plan.isRestDay ? <Badge tone="info">Rest day</Badge> : null}
            />
            <CardBody className="flex flex-col gap-4">
              {!plan.isRestDay ? <ProgressBar value={totals!.percent} /> : null}
              {plan.items.length === 0 && !plan.isRestDay ? <EmptyState title="ยังไม่มีรายการ" description="เพิ่มรายการด้านล่าง" /> : null}
              <ul className="flex flex-col divide-y divide-border">
                {plan.items.map((item, idx) => {
                  const lesson = item.lessonId ? registry.lessons[item.lessonId] : null;
                  return (
                    <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                      <form action={togglePlanItem} className="flex flex-1 items-center gap-3">
                        <input type="hidden" name="id" value={item.id} />
                        <button type="submit" aria-label={item.completed ? "ยกเลิกเครื่องหมายเสร็จ" : "ทำเครื่องหมายว่าเสร็จ"} className="shrink-0">
                          {item.completed ? <CheckCircle2 className="size-5 text-success" /> : <Circle className="size-5 text-muted hover:text-accent" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className={item.completed ? "text-sm text-muted line-through" : "text-sm text-text"}>{item.title}</p>
                          <p className="text-[11px] text-muted">
                            {item.scheduledTime ? `${item.scheduledTime} · ` : ""}
                            {trainingTypeLabel(item.category)} · {item.plannedMinutes} นาที
                            {item.completed && item.actualMinutes !== null ? ` · ทำจริง ${item.actualMinutes} นาที` : ""}
                            {lesson ? (
                              <>
                                {" · "}
                                <Link href={`/lessons/${lesson.id}`} className="text-accent hover:underline">{lesson.titleTh}</Link>
                              </>
                            ) : null}
                          </p>
                        </div>
                        {!item.completed ? (
                          <Input name="actualMinutes" type="number" min={0} max={600} placeholder={String(item.plannedMinutes)} className="h-8 w-20 text-xs" aria-label="เวลาที่ทำจริง (นาที)" />
                        ) : null}
                      </form>
                      <div className="flex items-center gap-1 sm:pl-2">
                        {!item.completed ? (
                          <Link
                            href={`/training?type=${item.category}&title=${encodeURIComponent(item.title)}&planItem=${item.id}${item.lessonId ? `&lesson=${encodeURIComponent(item.lessonId)}` : ""}`}
                            className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                            aria-label="เริ่มเซสชันจับเวลา"
                            title="เริ่มเซสชันจับเวลา"
                          >
                            <Play />
                          </Link>
                        ) : null}
                        <form action={movePlanItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="direction" value="up" />
                          <Button type="submit" variant="ghost" size="icon-sm" disabled={idx === 0} aria-label="เลื่อนขึ้น"><ArrowUp /></Button>
                        </form>
                        <form action={movePlanItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <input type="hidden" name="direction" value="down" />
                          <Button type="submit" variant="ghost" size="icon-sm" disabled={idx === plan.items.length - 1} aria-label="เลื่อนลง"><ArrowDown /></Button>
                        </form>
                        <form action={deletePlanItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <ConfirmSubmit message="ลบรายการนี้?">ลบ</ConfirmSubmit>
                        </form>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <form action={addPlanItem} className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-12">
                <input type="hidden" name="planId" value={plan.id} />
                <Select name="category" defaultValue="practice" className="sm:col-span-3" aria-label="ประเภท">
                  {TRAINING_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>{t.labelTh}</option>
                  ))}
                </Select>
                <Input name="title" required maxLength={200} placeholder="รายการใหม่" className="sm:col-span-4" aria-label="ชื่อรายการ" />
                <Input name="plannedMinutes" type="number" min={1} max={600} defaultValue={15} className="sm:col-span-1" aria-label="นาที" />
                <Input name="scheduledTime" type="time" className="sm:col-span-2" aria-label="เวลา" />
                <Select name="lessonId" defaultValue="" className="sm:col-span-2" aria-label="บทเรียน">
                  <option value="">ไม่ผูกบทเรียน</option>
                  {lessons.map((l) => (
                    <option key={l.id} value={l.id}>{l.titleTh}</option>
                  ))}
                </Select>
                <div className="sm:col-span-12">
                  <SubmitButton size="sm">เพิ่มรายการ</SubmitButton>
                </div>
              </form>
            </CardBody>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader title="ตั้งค่าแผนวันนี้" />
              <CardBody>
                <form action={updatePlan} className="flex flex-col gap-3">
                  <input type="hidden" name="id" value={plan.id} />
                  <Field label="ชื่อแผน" htmlFor="plan-title">
                    <Input id="plan-title" name="title" required maxLength={200} defaultValue={plan.title} />
                  </Field>
                  <Field label="เป้าหมาย (นาที)" htmlFor="plan-target">
                    <Input id="plan-target" name="targetMinutes" type="number" min={0} max={1440} defaultValue={plan.targetMinutes} />
                  </Field>
                  <label className="flex items-center gap-2 text-sm text-text">
                    <input type="checkbox" name="isRestDay" defaultChecked={plan.isRestDay} className="accent-[var(--accent)]" /> วันพัก
                  </label>
                  <Field label="หมายเหตุ" htmlFor="plan-notes">
                    <Textarea id="plan-notes" name="notes" rows={3} defaultValue={plan.notes ?? ""} />
                  </Field>
                  <div className="flex items-center justify-between">
                    <SubmitButton size="sm">บันทึก</SubmitButton>
                  </div>
                </form>
                <form action={deletePlan} className="mt-3 flex justify-end">
                  <input type="hidden" name="id" value={plan.id} />
                  <ConfirmSubmit message="ลบแผนของวันนี้และทุกรายการ?">ลบแผนวันนี้</ConfirmSubmit>
                </form>
              </CardBody>
            </Card>

            <Card>
              <CardHeader title="บันทึกเป็นเทมเพลต" description="ใช้ซ้ำทุกวัน วันทำงาน หรือวันที่เลือก" />
              <CardBody>
                <form action={saveAsTemplate} className="flex flex-col gap-3">
                  <input type="hidden" name="planId" value={plan.id} />
                  <Field label="ชื่อเทมเพลต" htmlFor="tpl-title">
                    <Input id="tpl-title" name="title" required maxLength={200} defaultValue={plan.title} />
                  </Field>
                  <Field label="การทำซ้ำ" htmlFor="tpl-rec">
                    <Select id="tpl-rec" name="recurrence" defaultValue="none">
                      {Object.entries(RECURRENCE_LABEL).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </Select>
                  </Field>
                  <fieldset className="flex flex-wrap gap-2 text-xs text-muted">
                    <legend className="mb-1 text-xs">วัน (สำหรับ “เลือกวันเอง”)</legend>
                    {WEEKDAYS.map((d) => (
                      <label key={d.value} className="flex items-center gap-1">
                        <input type="checkbox" name="recurrenceDays" value={d.value} className="accent-[var(--accent)]" /> {d.short}
                      </label>
                    ))}
                  </fieldset>
                  <div>
                    <SubmitButton size="sm" variant="secondary">บันทึกเทมเพลต</SubmitButton>
                  </div>
                </form>
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {templates.length > 0 ? (
        <Card className="mt-6">
          <CardHeader title={`เทมเพลตของฉัน (${templates.length})`} />
          <CardBody className="flex flex-col gap-3">
            {templates.map((t) => (
              <details key={t.id} className="rounded-lg border border-border px-4 py-3">
                <summary className="cursor-pointer text-sm text-text">
                  {t.title} <span className="text-xs text-muted">· {RECURRENCE_LABEL[t.recurrence]}{t.recurrence === "custom" ? ` (${t.recurrenceDayList.map((d) => WEEKDAYS[d]?.short).join(" ")})` : ""} · {t.items.length} รายการ · {formatMinutes(t.targetMinutes)}</span>
                </summary>
                <ul className="mt-3 flex flex-col gap-1 text-xs text-muted">
                  {t.items.map((i) => (
                    <li key={i.id}>{i.title} — {i.plannedMinutes} นาที</li>
                  ))}
                </ul>
                <form action={updateTemplateRecurrence} className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input type="hidden" name="id" value={t.id} />
                  <Input name="title" defaultValue={t.title} required maxLength={200} aria-label="ชื่อเทมเพลต" />
                  <Select name="recurrence" defaultValue={t.recurrence} aria-label="การทำซ้ำ">
                    {Object.entries(RECURRENCE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </Select>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    {WEEKDAYS.map((d) => (
                      <label key={d.value} className="flex items-center gap-1">
                        <input type="checkbox" name="recurrenceDays" value={d.value} defaultChecked={t.recurrenceDayList.includes(d.value)} className="accent-[var(--accent)]" /> {d.short}
                      </label>
                    ))}
                  </div>
                  <div className="sm:col-span-3">
                    <SubmitButton size="sm" variant="secondary">อัปเดต</SubmitButton>
                  </div>
                </form>
                <form action={deletePlan} className="mt-2 flex justify-end">
                  <input type="hidden" name="id" value={t.id} />
                  <ConfirmSubmit message="ลบเทมเพลตนี้?">ลบเทมเพลต</ConfirmSubmit>
                </form>
              </details>
            ))}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
