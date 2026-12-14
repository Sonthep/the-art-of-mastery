import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { ArrowRight } from "lucide-react";
import { allExercises, getDisciplines, publishedLessons, registry } from "@/lib/content/registry";
import { TRAINING_TYPES, trainingTypeLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { startSession, deleteSession } from "@/lib/actions/training";
import { disciplineTitle } from "@/lib/server/data";
import { formatDateTime, formatMinutes } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Training Ground" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function TrainingPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, settings } = await getContext();
  const db = getDb();
  const [active, recent, submissions] = await Promise.all([
    db
      .select()
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "active")))
      .orderBy(desc(schema.trainingSessions.startedAt)),
    db
      .select()
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "completed")))
      .orderBy(desc(schema.trainingSessions.startedAt))
      .limit(15),
    db
      .select()
      .from(schema.exerciseSubmissions)
      .where(eq(schema.exerciseSubmissions.userId, user.id))
      .orderBy(desc(schema.exerciseSubmissions.updatedAt)),
  ]);

  const subByExercise = new Map<string, (typeof submissions)[number]>();
  for (const s of submissions) if (!subByExercise.has(s.exerciseId)) subByExercise.set(s.exerciseId, s);
  const exercises = allExercises();
  const defaultType = one(sp.type) || "practice";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Training Ground"
        title="สนามฝึก"
        description="ฝึกอย่างตั้งใจ บันทึกเวลา ข้อสังเกต และประเมินตนเองตามเกณฑ์ — ไม่มีการให้คะแนนโดย AI"
      />

      {active.length > 0 ? (
        <div className="mb-6 flex flex-col gap-2">
          {active.map((s) => (
            <Link
              key={s.id}
              href={`/training/session/${s.id}`}
              className="flex items-center justify-between rounded-xl border border-accent/40 bg-accent/5 px-5 py-4"
            >
              <div>
                <p className="text-xs text-accent">กำลังฝึก · เริ่ม {formatDateTime(s.startedAt, settings.timezone)}</p>
                <p className="text-sm text-text">{s.title}</p>
              </div>
              <ArrowRight className="size-4 text-accent" />
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="เริ่มเซสชันใหม่" description="จับเวลาและบันทึกผลเมื่อจบ" />
          <CardBody>
            <form action={startSession} className="flex flex-col gap-3">
              <Field label="ประเภทการฝึก" htmlFor="trainingType">
                <Select id="trainingType" name="trainingType" defaultValue={defaultType}>
                  {TRAINING_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.labelTh} · {t.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="หัวข้อ / เป้าหมายของเซสชัน" htmlFor="title">
                <Input id="title" name="title" required maxLength={200} defaultValue={one(sp.title)} placeholder="เช่น ฝึกเขียนอุปลักษณ์ 10 ชุด" />
              </Field>
              <Field label="ศาสตร์" htmlFor="disciplineId">
                <Select id="disciplineId" name="disciplineId" defaultValue={one(sp.discipline)}>
                  <option value="">— ไม่ระบุ —</option>
                  {getDisciplines().map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.titleTh}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="บทเรียนที่เกี่ยวข้อง" htmlFor="lessonId">
                <Select id="lessonId" name="lessonId" defaultValue={one(sp.lesson)}>
                  <option value="">— ไม่ระบุ —</option>
                  {publishedLessons().map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.titleTh}
                    </option>
                  ))}
                </Select>
              </Field>
              <input type="hidden" name="planItemId" value={one(sp.planItem)} />
              <SubmitButton>เริ่มฝึก</SubmitButton>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={`แบบฝึกจากบทเรียน (${exercises.length})`} description="ร่าง → ส่ง → แก้ไขเป็นเวอร์ชัน → ประเมินตนเองตามเกณฑ์" />
          <CardBody className="flex flex-col divide-y divide-border p-2">
            {exercises.map(({ exercise, lesson }) => {
              const sub = subByExercise.get(exercise.id);
              return (
                <Link
                  key={exercise.id}
                  href={`/training/exercise/${encodeURIComponent(exercise.id)}`}
                  className="flex items-center gap-3 rounded-md px-3 py-2.5 hover:bg-elevated"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-text">{exercise.title}</p>
                    <p className="truncate text-[11px] text-muted">
                      {registry.disciplines.find((d) => d.id === lesson.disciplineId)?.titleTh} · {lesson.titleTh} ·{" "}
                      {trainingTypeLabel(exercise.type)} · {exercise.estimatedMinutes} นาที
                    </p>
                  </div>
                  {sub ? (
                    sub.status === "submitted" ? (
                      <Badge tone="success">ส่งแล้ว v{sub.revisionCount}</Badge>
                    ) : (
                      <Badge tone="warning">ร่าง</Badge>
                    )
                  ) : null}
                </Link>
              );
            })}
          </CardBody>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader title="ประวัติเซสชัน" description="15 เซสชันล่าสุดที่ฝึกจบ" />
        <CardBody>
          {recent.length === 0 ? (
            <EmptyState title="ยังไม่มีเซสชันที่ฝึกจบ" description="เริ่มเซสชันแรกจากแบบฟอร์มด้านบน" />
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {recent.map((s) => (
                <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text">{s.title}</p>
                    <p className="text-[11px] text-muted">
                      {trainingTypeLabel(s.trainingType)}
                      {s.disciplineId ? ` · ${disciplineTitle(s.disciplineId)}` : ""} · {formatDateTime(s.startedAt, settings.timezone)}
                      {s.selfRating ? ` · ประเมินตนเอง ${s.selfRating}/5` : ""}
                    </p>
                    {s.observations ? <p className="mt-1 line-clamp-2 text-xs text-muted">{s.observations}</p> : null}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted">{formatMinutes(s.durationSeconds / 60)}</span>
                    <form action={deleteSession}>
                      <input type="hidden" name="id" value={s.id} />
                      <ConfirmSubmit message="ลบเซสชันนี้?">ลบ</ConfirmSubmit>
                    </form>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
