import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getExercise, getLesson } from "@/lib/content/registry";
import { trainingTypeLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { abandonSession, completeSession } from "@/lib/actions/training";
import { formatDateTime } from "@/lib/utils/dates";
import { disciplineTitle } from "@/lib/server/data";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { SessionTimer } from "@/components/training/session-timer";
import { buttonVariants } from "@/components/ui/button";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, settings } = await getContext();
  const db = getDb();
  const session = await db.query.trainingSessions.findFirst({
    where: and(eq(schema.trainingSessions.id, id), eq(schema.trainingSessions.userId, user.id)),
  });
  if (!session) notFound();
  const planItem = session.planItemId
    ? await db.query.trainingPlanItems.findFirst({ where: eq(schema.trainingPlanItems.id, session.planItemId) })
    : undefined;
  const exercise = session.exerciseId ? getExercise(session.exerciseId) : undefined;
  const lesson = session.lessonId ? getLesson(session.lessonId) : undefined;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow={trainingTypeLabel(session.trainingType)}
        title={session.title}
        description={[
          session.disciplineId ? disciplineTitle(session.disciplineId) : null,
          `เริ่ม ${formatDateTime(session.startedAt, settings.timezone)}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      />

      {session.status !== "active" ? (
        <Notice tone="info">
          เซสชันนี้{session.status === "completed" ? "บันทึกเสร็จแล้ว" : "ถูกยกเลิก"} ·{" "}
          <Link href="/training" className="text-accent underline">กลับสนามฝึก</Link>
        </Notice>
      ) : (
        <div className="flex flex-col gap-6">
          <Card>
            <SessionTimer startedAt={session.startedAt} sessionId={session.id} plannedMinutes={planItem?.plannedMinutes ?? exercise?.exercise.estimatedMinutes} />
          </Card>

          {exercise ? (
            <Card>
              <CardHeader title={exercise.exercise.title} description={exercise.lesson.titleTh} />
              <CardBody>
                <p className="whitespace-pre-line text-sm leading-relaxed text-text">{exercise.exercise.prompt}</p>
                <Link href={`/training/exercise/${encodeURIComponent(exercise.exercise.id)}`} className={buttonVariants({ variant: "link", size: "sm", className: "mt-2" })}>
                  เปิดหน้าส่งงานของแบบฝึกนี้
                </Link>
              </CardBody>
            </Card>
          ) : lesson ? (
            <Link href={`/lessons/${lesson.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "self-start" })}>
              เปิดบทเรียน: {lesson.titleTh}
            </Link>
          ) : null}

          <Card>
            <CardHeader title="จบเซสชันและบันทึกผล" description="ข้อสังเกตและการประเมินตนเองเป็นข้อมูลเชิงอัตวิสัย จะแสดงแยกจากตัวชี้วัดเชิงวัตถุ" />
            <CardBody>
              <form action={completeSession} className="flex flex-col gap-4">
                <input type="hidden" name="id" value={session.id} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="เวลาที่ฝึกจริง (นาที)" htmlFor="minutes" hint="กรอกอัตโนมัติจากตัวจับเวลา แก้ไขได้">
                    <Input id="minutes" name="minutes" type="number" min={0} max={1440} required defaultValue={1} data-touched="" />
                  </Field>
                  <Field label="ประเมินตนเอง (1–5)" htmlFor="selfRating">
                    <Select id="selfRating" name="selfRating" defaultValue="">
                      <option value="">— ไม่ประเมิน —</option>
                      <option value="1">1 · ยังทำไม่ได้</option>
                      <option value="2">2 · ทำได้บางส่วน</option>
                      <option value="3">3 · ทำได้ตามเกณฑ์</option>
                      <option value="4">4 · ทำได้ดี</option>
                      <option value="5">5 · ทำได้ดีเยี่ยมและสม่ำเสมอ</option>
                    </Select>
                  </Field>
                </div>
                <Field label="ข้อสังเกต · Observations" htmlFor="observations" hint="อะไรได้ผล อะไรติดขัด ครั้งหน้าจะปรับอะไร">
                  <Textarea id="observations" name="observations" rows={5} maxLength={20000} />
                </Field>
                <div className="flex items-center justify-between">
                  <SubmitButton>บันทึกและจบเซสชัน</SubmitButton>
                </div>
              </form>
              <form action={abandonSession} className="mt-4 flex justify-end">
                <input type="hidden" name="id" value={session.id} />
                <ConfirmSubmit message="ยกเลิกเซสชันนี้โดยไม่บันทึกเวลา?">ยกเลิกเซสชัน</ConfirmSubmit>
              </form>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}
