import Link from "next/link";
import { ArrowRight, Bookmark, CheckCircle2, Lock } from "lucide-react";
import type { RegistryLesson } from "@/lib/content/schema";
import { isReadable } from "@/lib/content/registry";
import { LEVELS } from "@/lib/domain/constants";
import { StatusBadge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/misc";

export function LessonRow({
  lesson,
  progress,
  bookmarked,
  showDiscipline,
}: {
  lesson: RegistryLesson;
  progress?: { status: string; progressPercent: number } | undefined;
  bookmarked?: boolean;
  showDiscipline?: string;
}) {
  const readable = isReadable(lesson);
  const level = LEVELS.find((l) => l.value === lesson.level);
  const inner = (
    <>
      <div className="flex w-5 shrink-0 justify-center pt-1">
        {progress?.status === "completed" ? (
          <CheckCircle2 className="size-4 text-success" aria-label="completed" />
        ) : !readable ? (
          <Lock className="size-3.5 text-muted/60" aria-label="not yet available" />
        ) : (
          <span className="mt-1 size-2 rounded-full bg-accent/75 ring-4 ring-accent/15 transition-colors group-hover:bg-accent" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className={readable ? "text-sm font-medium text-text transition-colors group-hover:text-accent-strong" : "text-sm text-muted"}>
          {lesson.titleTh}
          <span className="ml-2 text-xs font-normal text-muted">{lesson.title}</span>
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          {showDiscipline ? <span className="rounded bg-elevated/80 px-1.5 py-0.5 text-text/80">{showDiscipline}</span> : null}
          <span>{level ? level.labelTh : `L${lesson.level}`}</span>
          <span>· {lesson.estimatedMinutes} นาที</span>
          <StatusBadge status={lesson.publicationStatus} />
          {bookmarked ? <Bookmark className="size-3.5 fill-accent text-accent" aria-label="bookmarked" /> : null}
        </div>
        {progress && progress.status !== "completed" && progress.progressPercent > 0 ? (
          <ProgressBar value={progress.progressPercent} className="mt-2.5 max-w-52" />
        ) : null}
      </div>
      {readable ? (
        <ArrowRight className="mt-1 size-4 shrink-0 text-muted/40 transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
      ) : null}
    </>
  );
  return readable ? (
    <Link
      href={`/lessons/${lesson.id}`}
      className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-elevated/70"
    >
      {inner}
    </Link>
  ) : (
    <div className="flex items-start gap-3 px-3 py-2.5" title="บทเรียนนี้อยู่ในแผนการพัฒนาเนื้อหา">
      {inner}
    </div>
  );
}
