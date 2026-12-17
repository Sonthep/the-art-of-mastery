import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { getLesson } from "@/lib/content/registry";
import { lessonMasteryLabel } from "@/lib/learning/state";
import { submitAssessment, deleteLearningEvidence } from "@/lib/actions/learning";
import { getDb, schema } from "@/lib/server/db";
import { getAssessment } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Assessment" };

const KIND_LABEL: Record<string, string> = {
  diagnostic: "ประเมินความพร้อม · Diagnostic",
  recall: "ทบทวนความจำ · Recall",
  understanding: "ความเข้าใจ · Understanding",
  practice: "ฝึกปฏิบัติ · Practice",
  transfer: "ถ่ายโอนความรู้ · Transfer",
  reflection: "สะท้อนคิด · Reflection",
};

const CLASS_LABEL: Record<string, string> = {
  objective: "ตรวจอัตโนมัติ",
  linked: "ประเมินตนเอง + แนบผลงาน",
  self_reported: "ประเมินตนเอง",
};

export default async function AssessmentPage({ params }: { params: Promise<{ lessonId: string; assessmentKey: string }> }) {
  const { lessonId, assessmentKey } = await params;
  const lesson = getLesson(lessonId);
  const assessment = await getAssessment(decodeURIComponent(assessmentKey));
  if (!lesson || !assessment || assessment.lessonId !== lesson.id) notFound();
  const { user, settings } = await getContext();
  const attempts = await getDb()
    .select()
    .from(schema.learningEvidence)
    .where(and(eq(schema.learningEvidence.userId, user.id), eq(schema.learningEvidence.assessmentKey, assessment.assessmentKey)))
    .orderBy(desc(schema.learningEvidence.createdAt))
    .limit(10);
  const objectiveCount = assessment.items.filter((i) => i.answerKey !== null).length;
  const maxLevel = Math.max(0, ...assessment.rubric.map((r) => r.masteryLevel));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href={`/lessons/${lesson.id}`} className="hover:text-text">
          {lesson.titleTh}
        </Link>{" "}
        / แบบประเมิน
      </nav>
      <PageHeader eyebrow={KIND_LABEL[assessment.kind] ?? assessment.kind} title={lesson.titleTh} description={assessment.instructions} />

      <Notice>
        {objectiveCount > 0
          ? `ข้อที่มีคำตอบตายตัว ${objectiveCount} ข้อจะตรวจอัตโนมัติด้วยการเทียบข้อความ ข้ออื่นเป็นคำตอบปลายเปิดที่ระบบไม่ให้คะแนน`
          : "แบบประเมินนี้เป็นปลายเปิดทั้งหมด ระบบไม่ให้คะแนนแทนคุณ ผลเป็นการประเมินตนเอง"}{" "}
        · ข้อมูลประเมินจากหลักสูตรรุ่น {assessment.provenance.sourceCommit.slice(0, 7)} (ตรวจทานโดย Agent ไม่ใช่ผู้เชี่ยวชาญ)
      </Notice>

      <form action={submitAssessment} className="mt-6 flex flex-col gap-5">
        <input type="hidden" name="assessmentKey" value={assessment.assessmentKey} />
        <Card>
          <CardHeader title="คำถาม" />
          <CardBody className="flex flex-col gap-4">
            {assessment.items.map((it, i) => (
              <Field key={it.itemKey} label={`${i + 1}. ${it.prompt}`} htmlFor={`item-${it.itemKey}`}>
                {it.answerKey !== null ? (
                  <Input id={`item-${it.itemKey}`} name={`item:${it.itemKey}`} maxLength={2000} autoComplete="off" />
                ) : (
                  <Textarea id={`item-${it.itemKey}`} name={`item:${it.itemKey}`} rows={4} maxLength={20000} />
                )}
                <span className="text-[11px] text-muted">
                  {it.answerKey !== null ? "ตรวจอัตโนมัติ" : "ปลายเปิด"} · หลักฐานที่คาดหวัง: {it.expectedEvidence}
                </span>
              </Field>
            ))}
          </CardBody>
        </Card>

        {assessment.readinessCriteria.length > 0 ? (
          <Card>
            <CardHeader title="เกณฑ์ความพร้อม · Readiness Criteria" description="ยืนยันเฉพาะข้อที่คุณทำได้จริง" />
            <CardBody className="flex flex-col gap-2">
              {assessment.readinessCriteria.map((c) => (
                <label key={c.criterionKey} className="flex items-start gap-2.5 text-sm text-text">
                  <input type="checkbox" name={`criterion:${c.criterionKey}`} className="mt-1 accent-[var(--color-accent)]" />
                  <span>
                    {c.description} {c.required ? <Badge tone="warning">จำเป็น</Badge> : null}
                    {c.acceptableEvidence.length ? <span className="block text-[11px] text-muted">หลักฐานที่ยอมรับ: {c.acceptableEvidence.join(", ")}</span> : null}
                  </span>
                </label>
              ))}
            </CardBody>
          </Card>
        ) : null}

        {assessment.rubric.length > 0 ? (
          <Card>
            <CardHeader title="เกณฑ์การประเมิน · Rubric" description="ระดับ 3 ขึ้นไปต้องแนบผลงานจริง (แบบฝึก พอร์ตโฟลิโอ บันทึก หรือเซสชันการฝึก) จึงจะนับเป็นหลักฐาน" />
            <CardBody className="flex flex-col gap-3">
              <ul className="flex flex-col gap-1.5 text-xs">
                {assessment.rubric.map((r) => (
                  <li key={r.criterionKey}>
                    <span className="font-medium text-text">{lessonMasteryLabel(r.masteryLevel)}</span> — {r.description}{" "}
                    <span className="text-muted">(ผ่านเมื่อ: {r.passCondition})</span>
                  </li>
                ))}
              </ul>
              <div className="grid gap-3 sm:grid-cols-3">
                <Field label="ระดับที่คุณประเมินตนเอง" htmlFor="selfLevel">
                  <Select id="selfLevel" name="selfLevel" defaultValue="">
                    <option value="">ไม่ระบุ</option>
                    {Array.from({ length: maxLevel + 1 }, (_, l) => (
                      <option key={l} value={l}>
                        {lessonMasteryLabel(l)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="แนบหลักฐาน (ชนิด)" htmlFor="linkedType">
                  <Select id="linkedType" name="linkedType" defaultValue="">
                    <option value="">ไม่แนบ</option>
                    <option value="submission">แบบฝึกที่ส่งแล้ว</option>
                    <option value="portfolio">ผลงานในพอร์ตโฟลิโอ</option>
                    <option value="journal">บันทึก Journal</option>
                    <option value="session">เซสชันการฝึก</option>
                  </Select>
                </Field>
                <Field label="รหัสรายการที่แนบ" htmlFor="linkedId">
                  <Input id="linkedId" name="linkedId" maxLength={64} placeholder="id จากหน้ารายการนั้น" />
                </Field>
              </div>
            </CardBody>
          </Card>
        ) : null}

        <div>
          <SubmitButton variant="primary">บันทึกผลการประเมิน</SubmitButton>
        </div>
      </form>

      {attempts.length > 0 ? (
        <Card className="mt-8">
          <CardHeader title="ผลที่บันทึกไว้" />
          <CardBody className="flex flex-col divide-y divide-border/60">
            {attempts.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0">
                <div>
                  <p className="text-text">{a.explanation}</p>
                  <p className="mt-0.5 text-muted">
                    {formatDateTime(a.createdAt, settings.timezone)} · <Badge>{CLASS_LABEL[a.evidenceClass] ?? a.evidenceClass}</Badge>
                  </p>
                </div>
                <form action={deleteLearningEvidence}>
                  <input type="hidden" name="id" value={a.id} />
                  <ConfirmSubmit message="ลบผลการประเมินนี้?">ลบ</ConfirmSubmit>
                </form>
              </div>
            ))}
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
