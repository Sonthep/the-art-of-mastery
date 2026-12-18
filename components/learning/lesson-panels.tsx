import Link from "next/link";
import { ClipboardCheck, Flag, Puzzle, Route } from "lucide-react";
import { getDiscipline, isReadable, registry } from "@/lib/content/registry";
import type { RegistryLesson } from "@/lib/content/schema";
import { LEVELS } from "@/lib/domain/constants";
import { relatedEdges, recommendedPrerequisites } from "@/lib/learning/graph";
import { getLessonGraph } from "@/lib/learning/runtime";
import { lessonMasteryLabel, masteryOf, readinessOf } from "@/lib/learning/state";
import { exercisesForLesson } from "@/lib/learning/integration";
import { getIntegrationExercises, getLessonAssessments, getLessonMeta, loadLearner } from "@/lib/server/learning";
import { addGoal, clearReadinessOverride, declarePriorExperience, removeGoal } from "@/lib/actions/learning";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SubmitButton } from "@/components/ui/submit";
import { ReadinessBadge, RELATION_LABEL } from "./readiness-badge";

const DIFFICULTY_LABEL: Record<string, string> = {
  beginner: "พื้นฐาน",
  intermediate: "ปานกลาง",
  advanced: "ขั้นสูง",
};

const BLOOM_LABEL: Record<string, string> = {
  remember: "จำ",
  understand: "เข้าใจ",
  apply: "ประยุกต์",
  analyze: "วิเคราะห์",
  evaluate: "ประเมิน",
  create: "สร้างสรรค์",
};

/** "understand_apply" → "เข้าใจ → ประยุกต์" */
function complexityLabel(value: string): string {
  return value.split("_").map((x) => BLOOM_LABEL[x] ?? x).join(" → ");
}

const ASSESSMENT_KIND_LABEL: Record<string, string> = {
  diagnostic: "ประเมินความพร้อม",
  recall: "ทบทวนความจำ",
  understanding: "ความเข้าใจ",
  practice: "ฝึกปฏิบัติ",
  transfer: "ถ่ายโอนความรู้",
  reflection: "สะท้อนคิด",
};

function LessonLink({ id, reason, tag }: { id: string; reason?: string; tag?: React.ReactNode }) {
  const l = registry.lessons[id];
  if (!l) return null;
  return (
    <li className="rounded-lg border border-border/70 bg-bg/40 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={isReadable(l) ? `/lessons/${l.id}` : `/curriculum/${l.disciplineId}#${l.topicId}`}
          className="text-sm text-text underline decoration-accent/40 underline-offset-4 hover:text-accent"
        >
          {l.titleTh}
        </Link>
        {tag}
      </div>
      {reason ? <p className="mt-1 text-xs leading-relaxed text-muted">{reason}</p> : null}
    </li>
  );
}

/** Before Learning: why, objectives, difficulty/time (only when data exists), prerequisites with reasons, readiness. */
export async function LessonBeforePanel({ lesson, userId }: { lesson: RegistryLesson; userId: string }) {
  const graph = getLessonGraph();
  const { state, goalRows } = await loadLearner(userId);
  const readiness = readinessOf(graph, state, lesson.id);
  const recommended = recommendedPrerequisites(graph, lesson.id);
  const [meta, allAssessments] = await Promise.all([getLessonMeta(lesson.id), getLessonAssessments(lesson.id)]);
  const objectives = meta?.learningObjectives.length ? meta.learningObjectives : lesson.learningObjectives;
  const diagnostics = allAssessments.filter((a) => a.kind === "diagnostic");
  const goal = goalRows.find((g) => g.goalType === "lesson" && g.targetId === lesson.id);
  const override = state.overrides.find((o) => o.lessonId === lesson.id);
  const difficulty = meta?.difficulty ?? null;

  return (
    <Card className="mx-auto mb-8 max-w-[48rem]" aria-labelledby="before-learning">
      <CardHeader
        title={<span id="before-learning">ก่อนเริ่มเรียน · Before Learning</span>}
        description="ความพร้อมเป็นคำแนะนำ ไม่ใช่การล็อก — เริ่มเรียนบทนี้ได้ทันทีเมื่อเข้าใจข้อจำกัด"
      />
      <CardBody className="flex flex-col gap-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <ReadinessBadge readiness={readiness.readiness} />
          <p className="text-xs text-muted">{readiness.explanation}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-muted">ระดับในหลักสูตร</dt>
            <dd className="text-text">{LEVELS.find((l) => l.value === lesson.level)?.labelTh ?? lesson.level}</dd>
          </div>
          <div>
            <dt className="text-muted">ความยาก</dt>
            <dd className="text-text">{difficulty !== null ? DIFFICULTY_LABEL[difficulty] ?? difficulty : <span className="text-muted/80">ยังไม่ได้ประเมิน</span>}
              {meta?.cognitiveComplexity ? (
                <span className="block text-muted">ระดับการคิด: {complexityLabel(meta.cognitiveComplexity)}</span>
              ) : null}
            </dd>
          </div>
          <div>
            <dt className="text-muted">เวลาศึกษาโดยประมาณ</dt>
            <dd className="text-text">~{meta?.estimatedStudyMinutes ?? lesson.estimatedMinutes} นาที</dd>
          </div>
          <div>
            <dt className="text-muted">ความเชี่ยวชาญ (หลักฐาน)</dt>
            <dd className="text-text">{lessonMasteryLabel(masteryOf(state, lesson.id).level)}</dd>
          </div>
        </dl>

        {objectives.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">วัตถุประสงค์การเรียนรู้ · Learning Objectives</p>
            <ul className="list-disc space-y-1 pl-5 text-xs leading-relaxed text-text/85">
              {objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {readiness.prerequisites.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">พื้นฐานบังคับ · Required Prerequisites</p>
            <ul className="flex flex-col gap-2">
              {readiness.prerequisites.map((p) => (
                <LessonLink
                  key={p.lessonId}
                  id={p.lessonId}
                  reason={p.reason}
                  tag={
                    p.satisfied ? (
                      <Badge tone="success">
                        {p.satisfiedBy === "completed" ? "เรียนแล้ว" : p.satisfiedBy === "evidence" ? "มีหลักฐาน" : p.satisfiedBy === "diagnostic_pass" ? "ผ่านประเมิน" : "มีประสบการณ์"}
                      </Badge>
                    ) : (
                      <Badge tone="warning">ยังไม่มี</Badge>
                    )
                  }
                />
              ))}
            </ul>
          </div>
        ) : null}

        {recommended.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">ควรเรียนก่อน · Recommended Prerequisites</p>
            <ul className="flex flex-col gap-2">
              {recommended.map((e) => (
                <LessonLink
                  key={e.source}
                  id={e.source}
                  reason={e.reason}
                  tag={e.reviewStatus === "needs_review" ? <Badge>รอตรวจทาน</Badge> : state.progress.get(e.source) === "completed" ? <Badge tone="success">เรียนแล้ว</Badge> : null}
                />
              ))}
            </ul>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {diagnostics.map((a) => (
            <Link
              key={a.assessmentKey}
              href={`/lessons/${lesson.id}/assess/${encodeURIComponent(a.assessmentKey)}`}
              className={buttonVariants({ variant: "secondary", size: "sm" })}
            >
              <ClipboardCheck /> ประเมินความรู้เดิม
            </Link>
          ))}
          {override ? (
            <form action={clearReadinessOverride}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <SubmitButton size="sm" variant="ghost">
                ยกเลิกการยืนยัน{override.kind === "diagnostic_pass" ? "ผลประเมิน" : "ประสบการณ์เดิม"}
              </SubmitButton>
            </form>
          ) : readiness.readiness === "foundation_needed" || readiness.readiness === "partially_ready" ? (
            <form action={declarePriorExperience}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <SubmitButton size="sm" variant="ghost">
                ฉันมีพื้นฐานนี้แล้ว (ประเมินตนเอง)
              </SubmitButton>
            </form>
          ) : null}
          {goal ? (
            <form action={removeGoal} className="ml-auto">
              <input type="hidden" name="id" value={goal.id} />
              <SubmitButton size="sm" variant="ghost">
                <Flag /> นำออกจากเป้าหมาย
              </SubmitButton>
            </form>
          ) : (
            <form action={addGoal} className="ml-auto">
              <input type="hidden" name="goalType" value="lesson" />
              <input type="hidden" name="targetId" value={lesson.id} />
              <SubmitButton size="sm" variant="ghost">
                <Flag /> ตั้งเป็นเป้าหมาย
              </SubmitButton>
            </form>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

/** After Learning: evidence-based mastery, assessments, typed relationships with reasons, recommended next. */
export async function LessonAfterPanel({ lesson, userId }: { lesson: RegistryLesson; userId: string }) {
  const graph = getLessonGraph();
  const { state } = await loadLearner(userId);
  const mastery = masteryOf(state, lesson.id);
  const [meta, allAssessments, exercises] = await Promise.all([getLessonMeta(lesson.id), getLessonAssessments(lesson.id), getIntegrationExercises()]);
  const assessments = allAssessments.filter((a) => a.kind !== "diagnostic");
  const integrations = exercisesForLesson(exercises, lesson.id);
  const related = relatedEdges(graph, lesson.id, ["advanced_continuation", "practical_application", "complementary_lesson", "cross_disciplinary_connection"]);
  const next = related.filter((e) => e.type === "advanced_continuation" && e.source === lesson.id);

  return (
    <Card aria-labelledby="after-learning">
      <CardHeader
        title={<span id="after-learning">หลังเรียน · After Learning</span>}
        description="ความเชี่ยวชาญเปลี่ยนจากหลักฐานการประเมินเท่านั้น — การอ่านจบไม่เพิ่มระดับ"
      />
      <CardBody className="flex flex-col gap-4 text-sm">
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-lg border border-border/70 bg-bg/40 px-3 py-2">
            <p className="text-muted">ระดับจากหลักฐาน (ตรวจอัตโนมัติ/แนบผลงาน)</p>
            <p className="mt-0.5 text-text">{lessonMasteryLabel(mastery.level)}</p>
          </div>
          <div className="rounded-lg border border-border/70 bg-bg/40 px-3 py-2">
            <p className="text-muted">ระดับที่ประเมินตนเอง (ไม่มีหลักฐานแนบ)</p>
            <p className="mt-0.5 text-text">{mastery.selfReportedLevel === null ? "—" : lessonMasteryLabel(mastery.selfReportedLevel)}</p>
          </div>
        </div>

        {assessments.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {assessments.map((a) => (
              <Link
                key={a.assessmentKey}
                href={`/lessons/${lesson.id}/assess/${encodeURIComponent(a.assessmentKey)}`}
                className={buttonVariants({ variant: "secondary", size: "sm" })}
              >
                <ClipboardCheck /> {ASSESSMENT_KIND_LABEL[a.kind] ?? a.kind}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted">
            ยังไม่มีแบบประเมินที่ตรวจทานแล้วสำหรับบทนี้ — ใช้คำถามทบทวนและแบบฝึกด้านบน แล้วบันทึกหลักฐานใน{" "}
            <Link href={`/progress/mastery?discipline=${lesson.disciplineId}`} className="text-accent underline">
              Mastery Tracker
            </Link>
          </p>
        )}

        {meta?.practicalApplications.length ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">การนำไปใช้จริง · Real-world Application</p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-text/85">
              {meta.practicalApplications.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {next.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">บทถัดไปที่แนะนำ · Recommended Next Lesson</p>
            <ul className="flex flex-col gap-2">
              {next.map((e) => (
                <LessonLink key={e.target} id={e.target} reason={e.reason} />
              ))}
            </ul>
          </div>
        ) : null}

        {related.filter((e) => e.type !== "advanced_continuation").length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">บทที่เกี่ยวข้อง · Related Lessons</p>
            <ul className="flex flex-col gap-2">
              {related
                .filter((e) => e.type !== "advanced_continuation")
                .map((e) => {
                  const other = e.source === lesson.id ? e.target : e.source;
                  const d = getDiscipline(registry.lessons[other]?.disciplineId ?? "");
                  return (
                    <LessonLink
                      key={`${e.type}:${other}`}
                      id={other}
                      reason={e.reason}
                      tag={
                        <>
                          <Badge tone="info">{RELATION_LABEL[e.type]}</Badge>
                          {d && d.id !== lesson.disciplineId ? <Badge>{d.titleTh}</Badge> : null}
                        </>
                      }
                    />
                  );
                })}
            </ul>
          </div>
        ) : null}

        {integrations.length > 0 ? (
          <div>
            <p className="mb-1.5 text-xs font-medium text-accent">ใช้ในแบบฝึกบูรณาการ · Integration Exercises</p>
            <ul className="flex flex-col gap-2">
              {integrations.map((ex) => (
                <li key={ex.exerciseKey}>
                  <Link
                    href={`/integration/${encodeURIComponent(ex.exerciseKey)}`}
                    className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-bg/40 px-3 py-2 text-xs transition-colors hover:border-accent/45"
                  >
                    <Puzzle className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block break-words text-text">{ex.title}</span>
                      <span className="block text-muted">{ex.disciplineIds.map((d) => getDiscipline(d)?.titleTh ?? d).join(" + ")}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <Link href={`/paths/roadmap?view=dependency&focus=${encodeURIComponent(lesson.id)}`} className="inline-flex items-center gap-1.5 text-xs text-accent underline-offset-4 hover:underline">
          <Route className="size-3.5" aria-hidden="true" /> ดูความสัมพันธ์ของบทนี้ในแผนที่การเรียน
        </Link>
      </CardBody>
    </Card>
  );
}
