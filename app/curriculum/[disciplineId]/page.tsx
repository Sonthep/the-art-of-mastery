import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight } from "lucide-react";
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
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-muted">
        <Link href="/curriculum" className="hover:text-text">
          หลักสูตร
        </Link>
        <ChevronRight className="size-3.5 text-muted/60" />
        <span className="text-text">{discipline.titleTh}</span>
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

      <div className="mb-6 grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <Stat label="โมดูล" value={discipline.moduleIds.length} />
        <Stat
          label="บทเรียนทั้งหมด"
          value={stats.total}
          hint={stats.drafts ? `เผยแพร่ ${stats.published} · ฉบับร่าง ${stats.drafts}` : `เผยแพร่ ${stats.published}`}
        />
        <Stat label="เรียนจบ" value={done} />
        <Stat label="ระดับที่ประเมิน" value={level} hint={masteryLabel(level)} />
      </div>

      {discipline.moduleIds.length > 1 ? (
        <div className="mb-7 flex flex-wrap items-center gap-1.5 rounded-2xl border border-border/80 bg-surface/80 p-3">
          <span className="mr-1 px-1 text-[11px] font-medium text-muted">ข้ามไปโมดูล:</span>
          {discipline.moduleIds.map((mid, mi) => {
            const mod = registry.modules[mid]!;
            return (
              <a
                key={mid}
                href={`#${mid}`}
                className="rounded-lg border border-border/80 bg-bg/60 px-2.5 py-1 text-xs text-muted transition-colors hover:border-accent/45 hover:text-text"
              >
                <span className="mr-1 font-mono text-[10.5px] text-accent">
                  {discipline.number}.{mi + 1}
                </span>
                {mod.titleTh}
              </a>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-col gap-6">
        {discipline.moduleIds.map((mid, mi) => {
          const mod = registry.modules[mid]!;
          const modLessons = mod.items
            .filter((it) => it.kind === "topic")
            .flatMap((it) => registry.topics[it.topicId]?.lessonIds ?? [])
            .map((id) => registry.lessons[id]!)
            .filter(Boolean);
          const modDone = modLessons.filter((l) => progress.get(l.id)?.status === "completed").length;
          return (
            <Card key={mid} id={mid} className="scroll-mt-20 overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/80 bg-elevated/35 px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-medium text-accent">
                    {discipline.number}.{mi + 1}
                  </p>
                  <h2 className="mt-0.5 font-serif text-lg font-semibold text-text">
                    {mod.titleTh} <span className="text-sm font-normal text-muted">· {mod.title}</span>
                  </h2>
                  {mod.description ? <p className="mt-1 text-xs leading-relaxed text-muted">{mod.description}</p> : null}
                </div>
                {modLessons.length > 0 ? (
                  <Badge tone={modDone === modLessons.length ? "success" : "neutral"} className="tabular-nums">
                    {modDone}/{modLessons.length} บท
                  </Badge>
                ) : null}
              </div>
              <div className="flex flex-col divide-y divide-border/70">
                {mod.items.map((item) => {
                  const topic = registry.topics[item.topicId];
                  if (!topic) return null;
                  if (item.kind === "ref") {
                    const home = registry.disciplines.find((d) => d.id === topic.disciplineId);
                    return (
                      <div key={`ref-${item.topicId}`} id={item.topicId} className="flex items-start gap-3 px-5 py-3.5 sm:px-6">
                        <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-info" />
                        <div className="min-w-0 flex-1 text-sm">
                          <Link href={`/curriculum/${topic.disciplineId}#${topic.id}`} className="font-medium text-text hover:text-accent">
                            {topic.titleTh} <span className="text-xs font-normal text-muted">· {topic.title}</span>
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
                    <div key={topic.id} id={topic.id} className="scroll-mt-20 px-3 py-4 sm:px-4">
                      <div className="flex items-center justify-between gap-3 px-2.5">
                        <h3 className="text-sm font-semibold text-text">
                          {topic.titleTh} <span className="text-xs font-normal text-muted">· {topic.title}</span>
                        </h3>
                        <span className="font-mono text-[11px] tabular-nums text-muted">
                          {tDone}/{lessons.length}
                        </span>
                      </div>
                      {topic.description ? <p className="mt-0.5 px-2.5 text-[11.5px] text-muted">{topic.description}</p> : null}
                      <div className="mt-2 flex flex-col gap-0.5">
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
      <div className="mt-8 rounded-2xl border border-border/80 bg-surface/80 p-5">
        <ProgressBar value={stats.readable ? (done / stats.readable) * 100 : 0} />
        <p className="mt-2.5 text-[11.5px] text-muted">
          ความคืบหน้าการเรียน (Progress) แยกจากระดับความเชี่ยวชาญ (Mastery) — การเรียนจบไม่ได้เพิ่มระดับความเชี่ยวชาญโดยอัตโนมัติ
        </p>
      </div>
    </div>
  );
}
