import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, GitMerge, Puzzle } from "lucide-react";
import { getDiscipline, registry } from "@/lib/content/registry";
import { getCrossPlan } from "@/lib/server/learning";
import { EXERCISE_STAGE_LABEL } from "@/lib/learning/cross";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState, ProgressBar } from "@/components/ui/misc";
import { RELATION_LABEL } from "./readiness-badge";

/**
 * Dashboard "Cross-disciplinary Application": integration exercises the learner is close to,
 * and reviewed links from studied lessons into other disciplines. Loads its own data.
 */
export async function CrossDisciplinaryCard({
  userId,
  title = "ประยุกต์ข้ามศาสตร์ · Cross-disciplinary Application",
  limit = 3,
}: {
  userId: string;
  title?: ReactNode;
  limit?: number;
}) {
  const suggestions = await getCrossPlan(userId, limit);
  const disciplineName = (id: string) => getDiscipline(id)?.titleTh ?? id;
  const lessonTitle = (id: string) => registry.lessons[id]?.titleTh ?? id;
  return (
    <Card>
      <CardHeader
        title={title}
        description="นำสิ่งที่เรียนจากหลายศาสตร์มาใช้ร่วมกัน · จากแบบฝึกบูรณาการและความเชื่อมโยงที่ตรวจทานแล้ว"
        action={
          <Link href="/integration" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            แบบฝึกทั้งหมด <ArrowRight />
          </Link>
        }
      />
      <CardBody className="flex flex-col gap-3">
        {suggestions.length === 0 ? (
          <EmptyState
            title="ยังไม่มีความเชื่อมโยงที่พร้อมใช้"
            description="เมื่อเรียนจบบทหรือผ่านการตรวจความเข้าใจแล้ว แบบฝึกที่ใช้หลายศาสตร์ร่วมกันและบทที่เชื่อมถึงกันจะขึ้นที่นี่"
          />
        ) : (
          suggestions.map((s) =>
            s.type === "exercise" ? (
              <Link
                key={`ex:${s.exerciseKey}`}
                href={s.href}
                className="group flex items-start gap-3 rounded-xl border border-border/85 bg-bg/45 px-4 py-3 transition-colors hover:border-accent/45 hover:bg-elevated/55"
              >
                <Puzzle className="mt-0.5 size-4 shrink-0 text-accent/80" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={s.stage === "preparing" ? "neutral" : "accent"}>{EXERCISE_STAGE_LABEL[s.stage]}</Badge>
                    {s.goal ? <Badge tone="info">เป้าหมาย</Badge> : null}
                    <span className="min-w-0 break-words text-sm font-medium text-text group-hover:text-accent-strong">{s.title}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted/90">{s.disciplineIds.map(disciplineName).join(" + ")}</p>
                  <div className="mt-2 flex items-center gap-2.5">
                    <ProgressBar value={Math.round((s.prepared / s.total) * 100)} className="flex-1" />
                    <span className="font-mono text-[11px] tabular-nums text-accent-strong">
                      {s.prepared}/{s.total}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted">{s.reason}</p>
                </div>
              </Link>
            ) : (
              <Link
                key={`cx:${s.fromLessonId}:${s.toLessonId}`}
                href={s.href}
                className="group flex items-start gap-3 rounded-xl border border-border/85 bg-bg/45 px-4 py-3 transition-colors hover:border-accent/45 hover:bg-elevated/55"
              >
                <GitMerge className="mt-0.5 size-4 shrink-0 text-accent/80" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="info">{RELATION_LABEL[s.relation]}</Badge>
                    {s.goal ? <Badge tone="info">เป้าหมาย</Badge> : null}
                    <span className="min-w-0 break-words text-sm font-medium text-text group-hover:text-accent-strong">
                      {lessonTitle(s.toLessonId)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted/90">
                    ต่อจาก &ldquo;{lessonTitle(s.fromLessonId)}&rdquo; ({disciplineName(registry.lessons[s.fromLessonId]?.disciplineId ?? "")}) →{" "}
                    {disciplineName(registry.lessons[s.toLessonId]?.disciplineId ?? "")}
                  </p>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted">{s.reason}</p>
                </div>
              </Link>
            ),
          )
        )}
      </CardBody>
    </Card>
  );
}
