import Link from "next/link";
import { Bookmark, CheckCircle2, Lock } from "lucide-react";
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
      <div className="flex w-5 shrink-0 justify-center pt-0.5">
        {progress?.status === "completed" ? (
          <CheckCircle2 className="size-4 text-success" aria-label="completed" />
        ) : !readable ? (
          <Lock className="size-3.5 text-muted/60" aria-label="not yet available" />
        ) : (
          <span className="mt-1.5 size-1.5 rounded-full bg-accent" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className={readable ? "text-sm text-text" : "text-sm text-muted"}>
          {lesson.titleTh}
          <span className="ml-2 text-xs text-muted">{lesson.title}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted">
          {showDiscipline ? <span>{showDiscipline}</span> : null}
          <span>{level ? level.labelTh : `L${lesson.level}`}</span>
          <span>· {lesson.estimatedMinutes} นาที</span>
          <StatusBadge status={lesson.publicationStatus} />
          {bookmarked ? <Bookmark className="size-3 fill-accent text-accent" aria-label="bookmarked" /> : null}
        </div>
        {progress && progress.status !== "completed" && progress.progressPercent > 0 ? (
          <ProgressBar value={progress.progressPercent} className="mt-2 max-w-48" />
        ) : null}
      </div>
    </>
  );
  return readable ? (
    <Link href={`/lessons/${lesson.id}`} className="flex gap-3 rounded-md px-2 py-2 transition-colors hover:bg-elevated">
      {inner}
    </Link>
  ) : (
    <div className="flex gap-3 px-2 py-2" title="บทเรียนนี้อยู่ในแผนการพัฒนาเนื้อหา">
      {inner}
    </div>
  );
}
