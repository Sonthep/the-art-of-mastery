import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { disciplineStats, getDiscipline, registry } from "@/lib/content/registry";
import { getBookmarkSet, getLatestMastery, getProgressMap } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { masteryLabel } from "@/lib/domain/constants";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader, ProgressBar, Stat } from "@/components/ui/misc";
import { buttonVariants } from "@/components/ui/button";
import { DisciplineIcon } from "@/components/discipline-icon";
import { LessonRow } from "@/components/lesson-row";

export default async function DisciplinePage({ params }: { params: Promise<{ disciplineId: string }> }) {
  const { disciplineId } = await params;
  const discipline = getDiscipline(disciplineId);
  if (!discipline) notFound();

  const { user } = await getContext();
  const [progress, bookmarks, mastery] = await Promise.all([
    getProgressMap(user.id),
    getBookmarkSet(user.id, "lesson"),
    getLatestMastery(user.id),
  ]);
  const stats = disciplineStats(discipline.id);
  const done = [...progress.values()].filter((p) => p.disciplineId === discipline.id && p.status === "completed").length;
  const level = mastery.get(discipline.id)?.level ?? 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/curriculum" className="hover:text-text">
          หลักสูตร
        </Link>{" "}
        / {discipline.titleTh}
      </nav>
      <PageHeader
        eyebrow={
          <span className="inline-flex items-center gap-2">
            <DisciplineIcon name={discipline.icon} className="size-3.5" /> Discipline {discipline.number}
          </span>
        }
        title={`${discipline.titleTh} · ${discipline.title}`}
        description={discipline.description}
        actions={
          <Link href={`/progress/mastery?discipline=${discipline.id}`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
            ประเมินความเชี่ยวชาญ
          </Link>
        }
      />

      <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="โมดูล" value={discipline.moduleIds.length} />
        <Stat label="บทเรียนทั้งหมด" value={stats.total} hint={stats.drafts ? `เผยแพร่ ${stats.published} · ฉบับร่าง ${stats.drafts}` : `เผยแพร่ ${stats.published}`} />
        <Stat label="เรียนจบ" value={done} />
        <Stat label="ระดับที่ประเมิน" value={level} hint={masteryLabel(level)} />
      </div>

      <div className="flex flex-col gap-6">
        {discipline.moduleIds.map((mid, mi) => {
          const mod = registry.modules[mid]!;
          return (
            <Card key={mid} id={mid} className="scroll-mt-20">
              <div className="border-b border-border px-5 py-4">
                <p className="font-mono text-[11px] text-muted">
                  {discipline.number}.{mi + 1}
                </p>
                <h2 className="font-serif text-lg font-semibold text-text">
                  {mod.titleTh} <span className="text-sm font-normal text-muted">· {mod.title}</span>
                </h2>
                {mod.description ? <p className="mt-1 text-xs text-muted">{mod.description}</p> : null}
              </div>
              <div className="flex flex-col divide-y divide-border">
                {mod.items.map((item) => {
                  const topic = registry.topics[item.topicId];
                  if (!topic) return null;
                  if (item.kind === "ref") {
                    const home = registry.disciplines.find((d) => d.id === topic.disciplineId);
                    return (
                      <div key={`ref-${item.topicId}`} id={item.topicId} className="flex items-start gap-3 px-5 py-3">
                        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-info" />
                        <div className="min-w-0 flex-1 text-sm">
                          <Link href={`/curriculum/${topic.disciplineId}#${topic.id}`} className="text-text hover:text-accent">
                            {topic.titleTh} <span className="text-xs text-muted">· {topic.title}</span>
                          </Link>
                          <p className="mt-0.5 text-[11px] text-muted">
                            หัวข้อหลักอยู่ใน {home?.titleTh} — ใช้ร่วมกันโดยไม่ซ้ำเนื้อหา{item.note ? ` · ${item.note}` : ""}
                          </p>
                        </div>
                        <Badge tone="info">ข้ามศาสตร์</Badge>
                      </div>
                    );
                  }
                  const lessons = topic.lessonIds.map((id) => registry.lessons[id]!).filter(Boolean);
                  const tDone = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
                  return (
                    <div key={topic.id} id={topic.id} className="scroll-mt-20 px-3 py-3">
                      <div className="flex items-center justify-between gap-3 px-2">
                        <h3 className="text-sm font-medium text-text">
                          {topic.titleTh} <span className="text-xs font-normal text-muted">· {topic.title}</span>
                        </h3>
                        <span className="text-[11px] text-muted">
                          {tDone}/{lessons.length}
                        </span>
                      </div>
                      {topic.description ? <p className="px-2 text-[11px] text-muted">{topic.description}</p> : null}
                      <div className="mt-1">
                        {lessons.map((l) => (
                          <LessonRow key={l.id} lesson={l} progress={progress.get(l.id)} bookmarked={bookmarks.has(l.id)} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
      <div className="mt-8">
        <ProgressBar value={stats.readable ? (done / stats.readable) * 100 : 0} />
        <p className="mt-2 text-[11px] text-muted">
          ความคืบหน้าการเรียน (Progress) แยกจากระดับความเชี่ยวชาญ (Mastery) — การเรียนจบไม่ได้เพิ่มระดับความเชี่ยวชาญโดยอัตโนมัติ
        </p>
      </div>
    </div>
  );
}
