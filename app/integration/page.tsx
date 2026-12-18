import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDiscipline, registry } from "@/lib/content/registry";
import { exerciseStatus } from "@/lib/learning/integration";
import { learning } from "@/lib/learning/runtime";
import { lessonMasteryLabel } from "@/lib/learning/state";
import { getIntegrationExercises, loadLearner } from "@/lib/server/learning";
import { getContext } from "@/lib/server/user-settings";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { EmptyState, Notice, PageHeader, ProgressBar } from "@/components/ui/misc";

export const metadata = { title: "Integration Exercises" };

const lessonExists = (id: string) => Boolean(registry.lessons[id]);

export default async function IntegrationPage() {
  const { user } = await getContext();
  const exercises = await getIntegrationExercises();
  const header = (
    <PageHeader
      eyebrow="ขั้นที่ 9 · Integrate"
      title="แบบฝึกบูรณาการข้ามศาสตร์"
      description="นำหลักจากหลายศาสตร์มาใช้ร่วมกันในสถานการณ์จริง ทำงานในโมดูลเดิมของแอป (พอร์ตโฟลิโอ บันทึก สนามฝึก ทบทวน แผนประจำวัน) แล้วกลับมาบันทึกหลักฐาน"
    />
  );

  if (exercises.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
        {header}
        <EmptyState
          title="ยังไม่มีแบบฝึกบูรณาการที่ผ่านการตรวจทาน"
          description="แบบฝึกจะแสดงเมื่อข้อมูลหลักสูตรที่ตรวจทานแล้วถูกนำเข้า ระหว่างนี้เรียนบทใดก็ได้จากหลักสูตร"
          action={
            <Link href="/curriculum" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              ไปที่หลักสูตร
            </Link>
          }
        />
      </div>
    );
  }

  const { state } = await loadLearner(user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      {header}
      <div className="mb-6">
        <Notice tone="info">
          ไม่มีการล็อก — เริ่มแบบฝึกใดก็ได้ แต่ควรเรียนบทที่เกี่ยวข้องก่อน ผลงานประเมินด้วยตนเองตามเกณฑ์ ระดับจะนับเป็นหลักฐานเมื่อยืนยันเกณฑ์ครบและแนบผลงานจริง
          · ข้อมูลตรวจทานโดย Agent{learning.sourceCommit ? ` (รุ่น ${learning.sourceCommit.slice(0, 7)})` : ""} ไม่ใช่ผู้เชี่ยวชาญ
        </Notice>
      </div>

      <ol className="flex flex-col gap-4">
        {exercises.map((ex) => {
          const s = exerciseStatus(ex, state, lessonExists);
          const best = s.bestLinkedLevel ?? s.bestSelfReportedLevel;
          return (
            <li key={ex.exerciseKey}>
              <Card>
                <CardBody className="flex flex-col gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {ex.disciplineIds.map((d) => (
                      <Badge key={d}>{getDiscipline(d)?.titleTh ?? d}</Badge>
                    ))}
                  </div>
                  <Link href={`/integration/${encodeURIComponent(ex.exerciseKey)}`} className="group">
                    <h2 className="break-words font-serif text-lg font-medium leading-snug text-text group-hover:text-accent">{ex.title}</h2>
                  </Link>
                  <p className="text-xs leading-relaxed text-muted">{ex.scenario}</p>
                  <div className="flex flex-col gap-1">
                    <p className="text-[11px] text-muted">
                      เตรียมพื้นฐานแล้ว {s.preparedLessonIds.length} จาก {s.lessonIds.length} บท
                    </p>
                    <ProgressBar
                      value={s.lessonIds.length ? (s.preparedLessonIds.length / s.lessonIds.length) * 100 : 0}
                      label={`บทพื้นฐานของ ${ex.title}`}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {s.submissions === 0 ? (
                        <Badge>ยังไม่ได้บันทึกผล</Badge>
                      ) : best !== null ? (
                        <Badge tone={s.bestLinkedLevel !== null ? "accent" : "neutral"}>
                          {s.bestLinkedLevel !== null ? "มีหลักฐาน" : "ประเมินตนเอง"}: {lessonMasteryLabel(best)}
                        </Badge>
                      ) : (
                        <Badge tone="info">บันทึกความคืบหน้าแล้ว {s.submissions} ครั้ง</Badge>
                      )}
                    </div>
                    <Link
                      href={`/integration/${encodeURIComponent(ex.exerciseKey)}`}
                      className={buttonVariants({ variant: "secondary", size: "sm" })}
                      aria-label={`เปิดแบบฝึก ${ex.title}`}
                    >
                      เปิดแบบฝึก <ArrowRight />
                    </Link>
                  </div>
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
