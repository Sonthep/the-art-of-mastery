import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Lock } from "lucide-react";
import { getDiscipline, getPath, isReadable, registry } from "@/lib/content/registry";
import { levelLabel } from "@/lib/domain/constants";
import { getProgressMap } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { PageHeader, ProgressBar } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";

export default async function PathPage({ params }: { params: Promise<{ pathId: string }> }) {
  const { pathId } = await params;
  const path = getPath(pathId);
  if (!path) notFound();
  const { user } = await getContext();
  const progress = await getProgressMap(user.id);
  const done = path.steps.filter((s) => progress.get(s.lessonId)?.status === "completed").length;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/paths" className="hover:text-text">เส้นทางการเรียน</Link> / {path.titleTh}
      </nav>
      <PageHeader eyebrow={levelLabel(path.level)} title={path.titleTh} description={path.description} />
      <ProgressBar value={(done / path.steps.length) * 100} className="mb-8" />
      <ol className="relative flex flex-col gap-3 border-l border-border pl-6">
        {path.steps.map((step, i) => {
          const lesson = registry.lessons[step.lessonId];
          if (!lesson) return null;
          const p = progress.get(lesson.id);
          const readable = isReadable(lesson);
          const Icon = p?.status === "completed" ? CheckCircle2 : readable ? Circle : Lock;
          const body = (
            <>
              <span className="absolute -left-[33px] top-4 flex size-4 items-center justify-center bg-bg">
                <Icon className={`size-4 ${p?.status === "completed" ? "text-success" : readable ? "text-accent" : "text-muted/60"}`} />
              </span>
              <p className="text-[11px] text-muted">
                ขั้นที่ {i + 1} · {getDiscipline(lesson.disciplineId)?.titleTh}
              </p>
              <p className={readable ? "text-sm text-text" : "text-sm text-muted"}>
                {lesson.titleTh} <span className="text-xs text-muted">· {lesson.title}</span>
              </p>
              {step.note ? <p className="mt-1 text-xs text-muted">{step.note}</p> : null}
              {!readable ? <Badge className="mt-2">วางแผน — เนื้อหายังไม่เผยแพร่</Badge> : null}
            </>
          );
          return (
            <li key={step.lessonId} className="relative">
              {readable ? (
                <Link href={`/lessons/${lesson.id}`} className="block rounded-lg border border-border bg-surface px-4 py-3 hover:border-accent/40">
                  {body}
                </Link>
              ) : (
                <div className="rounded-lg border border-dashed border-border px-4 py-3">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
