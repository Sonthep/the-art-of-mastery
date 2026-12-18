import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, CheckCircle2, Circle, CircleDot, Dumbbell, Gem, NotebookPen, Repeat } from "lucide-react";
import { getDiscipline, registry } from "@/lib/content/registry";
import { DEFAULT_INTEGRATION_LEVEL, INTEGRATION_KIND, INTEGRATION_LEVELS, exerciseStatus, instructionSteps } from "@/lib/learning/integration";
import { lessonMasteryLabel, masteryOf, progressOf } from "@/lib/learning/state";
import { deleteIntegrationSubmission, submitIntegration } from "@/lib/actions/learning";
import { getIntegrationExercise, loadLearner, recentArtifacts, type ArtifactType } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Integration Exercise" };

const PROGRESS_LABEL = { not_started: "ยังไม่เริ่ม", in_progress: "กำลังเรียน", completed: "เรียนจบแล้ว" } as const;
const CLASS_LABEL: Record<string, string> = { linked: "ประเมินตนเอง + แนบผลงาน", self_reported: "ประเมินตนเอง" };
const ARTIFACT_LABEL: Record<ArtifactType, string> = { portfolio: "ผลงานในพอร์ตโฟลิโอ", journal: "บันทึก Journal", session: "เซสชันการฝึกที่จบแล้ว" };
const artifactHref = (type: string, id: string) =>
  type === "portfolio" ? `/portfolio/${id}` : type === "journal" ? `/journal/${id}` : type === "session" ? `/training/session/${id}` : null;

const MODULES = [
  { href: "/portfolio", label: "พอร์ตโฟลิโอ", note: "ชิ้นงานที่มีเวอร์ชัน", icon: Gem },
  { href: "/journal/new", label: "บันทึก", note: "สะท้อนผลและสิ่งที่ปรับ", icon: NotebookPen },
  { href: "/training", label: "สนามฝึก", note: "จับเวลาการฝึกจริง", icon: Dumbbell },
  { href: "/review", label: "ทบทวน", note: "การ์ดทบทวนเว้นระยะ", icon: Repeat },
  { href: "/planner", label: "แผนประจำวัน", note: "ใส่ขั้นตอนลงแผน", icon: CalendarCheck },
] as const;

const lessonExists = (id: string) => Boolean(registry.lessons[id]);

export default async function IntegrationExercisePage({ params }: { params: Promise<{ exerciseKey: string }> }) {
  const { exerciseKey } = await params;
  const exercise = await getIntegrationExercise(decodeURIComponent(exerciseKey));
  if (!exercise) notFound();
  const { user, settings } = await getContext();
  const [{ state, evidenceRows }, artifacts] = await Promise.all([loadLearner(user.id), recentArtifacts(user.id)]);
  const status = exerciseStatus(exercise, state, lessonExists);
  const steps = instructionSteps(exercise.instructions);
  const missingLessons = exercise.lessonIds.filter((id) => !lessonExists(id));

  // One submission = the rows written together (same created_at); show one row per submission.
  const submissions = [
    ...new Map(
      evidenceRows
        .filter((r) => r.kind === INTEGRATION_KIND && r.assessmentKey === exercise.exerciseKey)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((r) => [r.createdAt, r] as const),
    ).values(),
  ];
  const artifactTitle = new Map(Object.values(artifacts).flat().map((a) => [`${a.type}:${a.id}`, a.title]));
  const hasArtifacts = Object.values(artifacts).some((list) => list.length > 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/integration" className="hover:text-text">
          แบบฝึกบูรณาการ
        </Link>{" "}
        / {exercise.disciplineIds.map((d) => getDiscipline(d)?.titleTh ?? d).join(" + ")}
      </nav>
      <PageHeader eyebrow="แบบฝึกบูรณาการข้ามศาสตร์ · Integration" title={exercise.title} />

      <div className="flex flex-col gap-5">
        <Card>
          <CardHeader title="สถานการณ์ · Scenario" />
          <CardBody>
            <p className="text-sm leading-relaxed text-text/90">{exercise.scenario}</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="ขั้นตอน · Steps" description="ทำในโมดูลเดิมของแอป — ไม่มีระบบแยกสำหรับแบบฝึกนี้" />
          <CardBody className="flex flex-col gap-4">
            <ol className="flex list-decimal flex-col gap-2 pl-5 text-sm leading-relaxed text-text/90 marker:text-accent">
              {steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <div className="rounded-lg border border-border/70 bg-bg/40 px-3 py-2 text-xs">
              <p className="font-medium text-accent">หลักฐานที่ต้องมี · Expected Evidence</p>
              <p className="mt-1 leading-relaxed text-text/85">{exercise.expectedEvidence}</p>
            </div>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {MODULES.map((m) => (
                <li key={m.href}>
                  <Link
                    href={m.href}
                    className="flex h-full items-start gap-2 rounded-lg border border-border/80 bg-bg/40 px-3 py-2 text-xs transition-colors hover:border-accent/45 hover:bg-elevated/55"
                  >
                    <m.icon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-medium text-text">{m.label}</span>
                      <span className="block text-muted">{m.note}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="บทที่ใช้ในแบบฝึกนี้ · Lessons"
            description={`เตรียมพื้นฐานแล้ว ${status.preparedLessonIds.length} จาก ${status.lessonIds.length} บท — แนะนำให้เรียนก่อน แต่ไม่บังคับ`}
          />
          <CardBody>
            <ul className="flex flex-col gap-2">
              {status.lessonIds.map((id) => {
                const l = registry.lessons[id]!;
                const progress = progressOf(state, id);
                const mastery = masteryOf(state, id);
                const Icon = progress === "completed" ? CheckCircle2 : progress === "in_progress" ? CircleDot : Circle;
                return (
                  <li key={id} className="flex items-start gap-3 rounded-xl border border-border/85 bg-bg/45 px-4 py-3">
                    <Icon
                      className={`mt-0.5 size-4 shrink-0 ${progress === "completed" ? "text-success" : progress === "in_progress" ? "text-accent" : "text-muted"}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <Link href={`/lessons/${id}`} className="break-words text-sm font-medium text-text hover:text-accent">
                        {l.titleTh}
                      </Link>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {getDiscipline(l.disciplineId)?.titleTh} · {PROGRESS_LABEL[progress]}
                      </p>
                      <Badge className="mt-1.5" tone={mastery.level !== null && mastery.level > 0 ? "accent" : "neutral"}>
                        ความเชี่ยวชาญ: {lessonMasteryLabel(mastery.level)}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
            {missingLessons.length > 0 ? (
              <p className="mt-3 text-[11px] text-muted">มี {missingLessons.length} บทในข้อมูลหลักสูตรที่ยังไม่มีในแอป จึงไม่แสดงและไม่บันทึกหลักฐานให้</p>
            ) : null}
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="บันทึกผล · Record Evidence"
            description="ยืนยันเฉพาะเกณฑ์ที่ผลงานของคุณทำได้จริง ระดับจะถูกบันทึกเมื่อยืนยันครบทุกข้อ และนับเป็นหลักฐานเมื่อแนบผลงานจริง"
          />
          <CardBody>
            <form action={submitIntegration} className="flex flex-col gap-5">
              <input type="hidden" name="exerciseKey" value={exercise.exerciseKey} />
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-xs font-medium text-accent">เกณฑ์การประเมิน · Assessment Criteria</legend>
                {exercise.assessmentCriteria.map((c, i) => (
                  <label key={i} className="flex items-start gap-2.5 text-sm text-text">
                    <input type="checkbox" name={`criterion:${i}`} className="mt-1 accent-[var(--color-accent)]" />
                    <span>{c}</span>
                  </label>
                ))}
              </fieldset>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="แนบผลงาน" htmlFor="artifact">
                  <Select id="artifact" name="artifact" defaultValue="">
                    <option value="">ไม่แนบ (นับเป็นการประเมินตนเอง)</option>
                    {(Object.keys(ARTIFACT_LABEL) as ArtifactType[]).map((type) =>
                      artifacts[type].length > 0 ? (
                        <optgroup key={type} label={ARTIFACT_LABEL[type]}>
                          {artifacts[type].map((a) => (
                            <option key={a.id} value={`${a.type}:${a.id}`}>
                              {a.title} · {formatDate(a.date.slice(0, 10))}
                            </option>
                          ))}
                        </optgroup>
                      ) : null,
                    )}
                  </Select>
                  {!hasArtifacts ? (
                    <span className="text-[11px] text-muted">ยังไม่มีผลงาน บันทึก หรือเซสชันที่จบแล้ว — สร้างในโมดูลด้านบนก่อนแล้วกลับมาแนบ</span>
                  ) : null}
                </Field>
                <Field label="ระดับที่ประเมินตนเอง" htmlFor="level">
                  <Select id="level" name="level" defaultValue={String(DEFAULT_INTEGRATION_LEVEL)}>
                    <option value="">ไม่ระบุ</option>
                    {INTEGRATION_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {lessonMasteryLabel(l)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="สะท้อนคิด (ไม่บังคับ)" htmlFor="reflection">
                <Textarea
                  id="reflection"
                  name="reflection"
                  rows={4}
                  maxLength={5000}
                  placeholder="ข้อจำกัด จุดที่ยังขาดข้อมูล หรือสิ่งที่ปรับหลังทดลองจริง"
                />
              </Field>

              <div>
                <SubmitButton variant="primary">บันทึกผล</SubmitButton>
              </div>
            </form>
          </CardBody>
        </Card>

        {submissions.length > 0 ? (
          <Card>
            <CardHeader title="ผลที่บันทึกไว้" description={`บันทึกลงทุกบทในแบบฝึกนี้ (${status.lessonIds.length} บท) ต่อหนึ่งครั้ง`} />
            <CardBody className="flex flex-col divide-y divide-border/60">
              {submissions.map((s) => {
                const href = s.linkedType && s.linkedId ? artifactHref(s.linkedType, s.linkedId) : null;
                const title = s.linkedType && s.linkedId ? artifactTitle.get(`${s.linkedType}:${s.linkedId}`) : undefined;
                return (
                  <div key={s.createdAt} className="flex items-start justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="text-text">{s.explanation}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-muted">
                        {formatDateTime(s.createdAt, settings.timezone)} · <Badge>{CLASS_LABEL[s.evidenceClass] ?? s.evidenceClass}</Badge>
                        {href ? (
                          <Link href={href} className="break-words text-accent underline decoration-accent/40 underline-offset-4">
                            {title ?? "ผลงานที่แนบ"}
                          </Link>
                        ) : null}
                      </p>
                    </div>
                    <form action={deleteIntegrationSubmission}>
                      <input type="hidden" name="exerciseKey" value={exercise.exerciseKey} />
                      <input type="hidden" name="createdAt" value={s.createdAt} />
                      <ConfirmSubmit message="ลบผลนี้ออกจากทุกบทในแบบฝึก?">ลบ</ConfirmSubmit>
                    </form>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        ) : null}

        <Notice tone="info">
          ข้อมูลแบบฝึกจากหลักสูตรรุ่น {exercise.provenance.sourceCommit.slice(0, 7)} ตรวจทานโดย Agent ไม่ใช่ผู้เชี่ยวชาญ — ระบบไม่ตรวจผลงานแทนคุณ
        </Notice>
      </div>
    </div>
  );
}
