import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { Play } from "lucide-react";
import { getExercise } from "@/lib/content/registry";
import { trainingTypeLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { deleteSubmission, newAttempt, saveSubmission, startSession } from "@/lib/actions/training";
import { formatDateTime } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ExercisePage({ params, searchParams }: { params: Promise<{ exerciseId: string }>; searchParams: SP }) {
  const { exerciseId } = await params;
  const sp = await searchParams;
  const found = getExercise(decodeURIComponent(exerciseId));
  if (!found) notFound();
  const { exercise, lesson } = found;
  const { user, settings } = await getContext();
  const db = getDb();

  const attempts = await db
    .select()
    .from(schema.exerciseSubmissions)
    .where(and(eq(schema.exerciseSubmissions.userId, user.id), eq(schema.exerciseSubmissions.exerciseId, exercise.id)))
    .orderBy(desc(schema.exerciseSubmissions.createdAt));
  const requested = one(sp.attempt);
  const current = attempts.find((a) => a.id === requested) ?? attempts[0];
  const revisions = current
    ? await db
        .select()
        .from(schema.exerciseRevisions)
        .where(eq(schema.exerciseRevisions.submissionId, current.id))
        .orderBy(asc(schema.exerciseRevisions.revisionNumber))
    : [];
  const saved = one(sp.saved);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/training" className="hover:text-text">สนามฝึก</Link> /{" "}
        <Link href={`/lessons/${lesson.id}`} className="hover:text-text">{lesson.titleTh}</Link>
      </nav>
      <PageHeader
        eyebrow={`${trainingTypeLabel(exercise.type)} · ~${exercise.estimatedMinutes} นาที`}
        title={exercise.title}
        actions={
          <form action={startSession}>
            <input type="hidden" name="trainingType" value={exercise.type} />
            <input type="hidden" name="title" value={exercise.title} />
            <input type="hidden" name="lessonId" value={lesson.id} />
            <input type="hidden" name="exerciseId" value={exercise.id} />
            <SubmitButton size="sm" pendingText="กำลังเริ่ม…">
              <Play /> จับเวลาฝึก
            </SubmitButton>
          </form>
        }
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader title="โจทย์ · Prompt" />
            <CardBody>
              <p className="whitespace-pre-line text-sm leading-relaxed text-text">{exercise.prompt}</p>
            </CardBody>
          </Card>
          {exercise.rubric.length > 0 ? (
            <Card>
              <CardHeader title="เกณฑ์ประเมิน · Rubric" description="ใช้ประเมินตนเองอย่างซื่อตรง" />
              <CardBody>
                <ul className="flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed text-muted">
                  {exercise.rubric.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          ) : null}
          <Card>
            <CardHeader
              title={`ความพยายาม (${attempts.length})`}
              action={
                <form action={newAttempt}>
                  <input type="hidden" name="exerciseId" value={exercise.id} />
                  <Button type="submit" size="sm" variant="ghost">+ ครั้งใหม่</Button>
                </form>
              }
            />
            <CardBody className="flex flex-col gap-1">
              {attempts.length === 0 ? <p className="text-xs text-muted">ยังไม่มี — เริ่มเขียนได้ทันทีในแบบฟอร์ม</p> : null}
              {attempts.map((a, i) => (
                <Link
                  key={a.id}
                  href={`/training/exercise/${encodeURIComponent(exercise.id)}?attempt=${a.id}`}
                  className={`flex items-center justify-between rounded px-2 py-1.5 text-xs ${a.id === current?.id ? "bg-elevated text-text" : "text-muted hover:bg-elevated"}`}
                >
                  <span>
                    ครั้งที่ {attempts.length - i} · {formatDateTime(a.updatedAt, settings.timezone)}
                  </span>
                  {a.status === "submitted" ? <Badge tone="success">v{a.revisionCount}</Badge> : <Badge tone="warning">ร่าง</Badge>}
                </Link>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-3">
          {saved === "draft" ? <Notice tone="success">บันทึกร่างแล้ว</Notice> : null}
          {saved === "submit" ? <Notice tone="success">ส่งแล้ว — บันทึกเป็นเวอร์ชัน {current?.revisionCount}</Notice> : null}
          <Card>
            <CardHeader
              title="งานของฉัน"
              description={current?.status === "submitted" ? `ส่งแล้ว ${current.revisionCount} เวอร์ชัน — แก้ไขแล้วส่งใหม่เพื่อสร้างเวอร์ชันถัดไป` : "ร่างได้ไม่จำกัด ส่งเมื่อพร้อม"}
            />
            <CardBody>
              <form action={saveSubmission} className="flex flex-col gap-4">
                <input type="hidden" name="exerciseId" value={exercise.id} />
                <input type="hidden" name="submissionId" value={current?.id ?? ""} />
                <Field label="คำตอบ / ผลงาน" htmlFor="answer">
                  <Textarea id="answer" name="answer" rows={12} maxLength={100000} defaultValue={current?.answer ?? ""} className="font-serif text-[15px]" />
                </Field>
                <Field label="ข้อสังเกตระหว่างทำ" htmlFor="observations">
                  <Textarea id="observations" name="observations" rows={3} defaultValue={current?.observations ?? ""} />
                </Field>
                <Field label="การนำไปใช้ในชีวิตจริง" htmlFor="realWorldApplication">
                  <Textarea id="realWorldApplication" name="realWorldApplication" rows={3} defaultValue={current?.realWorldApplication ?? ""} />
                </Field>
                <Field label="หลักฐาน (ลิงก์ ข้อมูล ผลลัพธ์ที่วัดได้)" htmlFor="evidence">
                  <Textarea id="evidence" name="evidence" rows={2} defaultValue={current?.evidence ?? ""} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="คะแนนประเมินตนเอง" htmlFor="selfScore">
                    <Select id="selfScore" name="selfScore" defaultValue={current?.selfScore ? String(current.selfScore) : ""}>
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n} / 5</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="บันทึกเวอร์ชัน (เมื่อส่ง)" htmlFor="revisionNote" className="sm:col-span-2">
                    <Input id="revisionNote" name="revisionNote" maxLength={1000} placeholder="เช่น ปรับ verse 2 ให้พาเรื่องไปข้างหน้า" />
                  </Field>
                </div>
                <Field label="ประเมินตนเองตามเกณฑ์" htmlFor="selfEvaluation" hint="ทีละข้อของ rubric: ผ่าน/ไม่ผ่าน เพราะอะไร">
                  <Textarea id="selfEvaluation" name="selfEvaluation" rows={4} defaultValue={current?.selfEvaluation ?? ""} />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" name="intent" value="draft" variant="secondary">บันทึกร่าง</Button>
                  <Button type="submit" name="intent" value="submit" variant="primary">ส่งเป็นเวอร์ชันใหม่</Button>
                </div>
              </form>
              {current ? (
                <form action={deleteSubmission} className="mt-4 flex justify-end">
                  <input type="hidden" name="id" value={current.id} />
                  <ConfirmSubmit message="ลบความพยายามครั้งนี้และทุกเวอร์ชัน?">ลบครั้งนี้</ConfirmSubmit>
                </form>
              ) : null}
            </CardBody>
          </Card>

          {revisions.length > 0 ? (
            <Card>
              <CardHeader title={`ประวัติเวอร์ชัน (${revisions.length})`} />
              <CardBody className="flex flex-col gap-2">
                {[...revisions].reverse().map((r) => (
                  <details key={r.id} className="rounded-lg border border-border px-4 py-3">
                    <summary className="cursor-pointer text-sm text-text">
                      v{r.revisionNumber} · {formatDateTime(r.createdAt, settings.timezone)}
                      {r.note ? <span className="ml-2 text-xs text-muted">— {r.note}</span> : null}
                    </summary>
                    <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 font-serif text-sm leading-relaxed text-muted">{r.answer}</p>
                  </details>
                ))}
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
