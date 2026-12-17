import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, CircleDot, RotateCcw } from "lucide-react";
import { registry } from "@/lib/content/registry";
import { foundationPaths, pathProgress, type FoundationPath } from "@/lib/learning/foundation";
import { availablePaths, getLessonGraph, learning, lessonAssessmentIndex } from "@/lib/learning/runtime";
import { lessonMasteryLabel, masteryOf, readinessOf, type LearnerState } from "@/lib/learning/state";
import { activePath, dueReviewLessons, loadLearner } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { setActivePath } from "@/lib/actions/learning";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, Notice, PageHeader, ProgressBar } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit";
import { ReadinessBadge } from "@/components/learning/readiness-badge";

export const metadata = { title: "Foundations of Mastery" };

const PROGRESS_LABEL = { not_started: "ยังไม่เริ่ม", in_progress: "กำลังเรียน", completed: "เรียนจบแล้ว" } as const;
const SECTION_LABEL: Record<FoundationPath["kind"], { title: string; note: string }> = {
  foundation_core: { title: "ชุดแกนหลัก · Core", note: "เริ่มที่นี่ — ทักษะการเรียนรู้ การกำกับตนเอง และการคิดที่ทุกศาสตร์ต้องใช้" },
  foundation_extended: { title: "ชุดต่อยอด · Extended", note: "ขยายรากฐานหลังชุดแกนหลัก เลือกเรียนตามความพร้อมและความสนใจได้" },
};

export default async function FoundationPage() {
  const { user, today } = await getContext();
  const paths = foundationPaths(availablePaths());

  if (paths.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
        <PageHeader eyebrow="Phase 1" title="รากฐานแห่งความเชี่ยวชาญ" description="Foundations of Mastery" />
        <EmptyState
          title="ยังไม่มีเส้นทางรากฐานที่ผ่านการตรวจทาน"
          description="เส้นทางนี้จะแสดงเมื่อข้อมูลหลักสูตรที่ตรวจทานแล้วถูกนำเข้า ระหว่างนี้เลือกเรียนบทใดก็ได้จากหลักสูตร"
          action={
            <Link href="/curriculum" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              ไปที่หลักสูตร
            </Link>
          }
        />
      </div>
    );
  }

  const [{ state, goals }, due] = await Promise.all([loadLearner(user.id), dueReviewLessons(user.id, today)]);
  const graph = getLessonGraph();
  const current = activePath(goals.pathKey);
  const scope = new Set(paths.flatMap((p) => p.steps.map((s) => s.lessonId)));
  const dueInScope = due.filter((id) => scope.has(id));
  const core = paths[0]!;
  const coreProgress = pathProgress(core, state);
  const nextId = coreProgress.nextLessonId ?? paths.map((p) => pathProgress(p, state).nextLessonId).find(Boolean) ?? null;
  const next = nextId ? registry.lessons[nextId] : undefined;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Phase 1 · Foundations of Mastery"
        title="รากฐานแห่งความเชี่ยวชาญ"
        description="ทักษะพื้นฐานที่ทำให้การเรียนทุกศาสตร์ได้ผล — แต่ละขั้นบอกเหตุผลว่าทำไมต้องเรียน ความพร้อม ความคืบหน้า และหลักฐานความเข้าใจของคุณ"
      />

      <Card className="mb-6">
        <CardBody className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-xs text-muted">
              ชุดแกนหลัก: เรียนจบ {coreProgress.completed} จาก {coreProgress.total} บท
              {coreProgress.inProgress ? ` · กำลังเรียน ${coreProgress.inProgress}` : ""}
            </p>
            <ProgressBar value={(coreProgress.completed / coreProgress.total) * 100} label="ความคืบหน้าชุดแกนหลัก" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {next ? (
              <Link href={`/lessons/${next.id}`} className={buttonVariants({ variant: "primary", size: "md" })}>
                {coreProgress.byLesson[next.id] === "in_progress" ? "เรียนต่อ" : "ขั้นถัดไป"}: {next.titleTh} <ArrowRight />
              </Link>
            ) : (
              <Badge tone="success">เรียนจบเส้นทางรากฐานแล้ว</Badge>
            )}
            {dueInScope.length > 0 ? (
              <Link href="/review" className={buttonVariants({ variant: "secondary", size: "md" })}>
                <RotateCcw /> ทบทวน {dueInScope.length} บทที่ถึงกำหนด
              </Link>
            ) : null}
          </div>
          {current && !paths.some((p) => p.key === current.key) ? (
            <form action={setActivePath} className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <input type="hidden" name="pathKey" value={core.key} />
              <span>คำแนะนำบนหน้าหลักตอนนี้อิงเส้นทาง “{current.title}”</span>
              <SubmitButton size="sm">ใช้เส้นทางรากฐานเป็นหลัก</SubmitButton>
            </form>
          ) : null}
        </CardBody>
      </Card>

      <div className="mb-6">
        <Notice tone="info">
          ความพร้อมเป็นคำแนะนำ ไม่ใช่การล็อก — เปิดเรียนบทใดก็ได้ ระดับความเชี่ยวชาญนับจากหลักฐานการประเมินเท่านั้น (การอ่านจบไม่นับเป็นความเชี่ยวชาญ)
          · ข้อมูลหลักสูตรตรวจทานโดย Agent{learning.sourceCommit ? ` (รุ่น ${learning.sourceCommit.slice(0, 7)})` : ""} ไม่ใช่ผู้เชี่ยวชาญ
        </Notice>
      </div>

      {paths.map((p) => (
        <PathSection key={p.key} path={p} state={state} graph={graph} />
      ))}
    </div>
  );
}

function PathSection({ path, state, graph }: { path: FoundationPath; state: LearnerState; graph: ReturnType<typeof getLessonGraph> }) {
  const prog = pathProgress(path, state);
  const label = SECTION_LABEL[path.kind];
  return (
    <section aria-labelledby={`sec-${path.key}`} className="mb-8">
      <Card>
        <CardHeader
          title={<span id={`sec-${path.key}`}>{label.title}</span>}
          description={`${label.note} · เรียนจบ ${prog.completed}/${prog.total}`}
        />
        <CardBody>
          <ol className="flex flex-col gap-3">
            {path.steps.map((s, i) => {
              const l = registry.lessons[s.lessonId];
              if (!l) return null;
              const progress = prog.byLesson[s.lessonId]!;
              const readiness = readinessOf(graph, state, s.lessonId);
              const mastery = masteryOf(state, s.lessonId);
              const assessments = lessonAssessmentIndex(s.lessonId);
              const diagnostic = assessments.find((a) => a.kind === "diagnostic");
              const minutes = learning.lessonIndex[s.lessonId]?.estimatedStudyMinutes ?? l.estimatedMinutes;
              const isNext = prog.nextLessonId === s.lessonId;
              const Icon = progress === "completed" ? CheckCircle2 : progress === "in_progress" ? CircleDot : Circle;
              return (
                <li
                  key={s.lessonId}
                  className={`rounded-xl border px-4 py-3 ${isNext ? "border-accent/55 bg-accent/5" : "border-border/85 bg-bg/45"}`}
                >
                  <div className="flex items-start gap-3">
                    <Icon
                      className={`mt-0.5 size-4 shrink-0 ${progress === "completed" ? "text-success" : progress === "in_progress" ? "text-accent" : "text-muted"}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-muted">
                        ขั้นที่ {i + 1} · {PROGRESS_LABEL[progress]} · ~{minutes} นาที{isNext ? " · ขั้นถัดไปที่แนะนำ" : ""}
                      </p>
                      <Link href={`/lessons/${l.id}`} className="break-words font-medium text-text hover:text-accent">
                        {l.titleTh}
                      </Link>
                      {s.reason ? (
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          <span className="text-text/80">ทำไมต้องเรียน:</span> {s.reason}
                        </p>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <ReadinessBadge readiness={readiness.readiness} />
                        <Badge tone={mastery.level !== null && mastery.level > 0 ? "accent" : "neutral"}>
                          ความเชี่ยวชาญ: {lessonMasteryLabel(mastery.level)}
                        </Badge>
                        {diagnostic && progress !== "completed" ? (
                          <Link
                            href={`/lessons/${l.id}/assess/${diagnostic.key}`}
                            className="text-accent underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
                          >
                            ประเมินความรู้เดิม
                          </Link>
                        ) : null}
                        {assessments.some((a) => a.kind !== "diagnostic") ? (
                          <span className="text-muted">มีแบบฝึก/แบบประเมินท้ายบท</span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </CardBody>
      </Card>
    </section>
  );
}
