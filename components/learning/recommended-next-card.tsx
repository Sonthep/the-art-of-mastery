import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { getDiscipline, registry } from "@/lib/content/registry";
import { getLearningPlan } from "@/lib/server/learning";
import { availablePaths, learning, LEARNING_STATUS_LABEL } from "@/lib/learning/runtime";
import { foundationPaths } from "@/lib/learning/foundation";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";
import { RECOMMENDATION_LABEL } from "./readiness-badge";

/**
 * Dashboard "Recommended Next": deterministic recommendations with a reason for each,
 * plus foundation gaps for the learner's goals. Loads its own data.
 */
export async function RecommendedNextCard({
  userId,
  today,
  availableMinutes,
  title = "เรียนอะไรต่อ · Recommended Next",
  limit = 5,
  excludeLessonIds = [],
}: {
  userId: string;
  today: string;
  availableMinutes: number | null;
  /** Lets a host page render the heading in its own style; the text stays the same by default. */
  title?: ReactNode;
  limit?: number;
  /** Lessons the host page already shows (e.g. its own "continue" list), so they are not repeated here. */
  excludeLessonIds?: readonly string[];
}) {
  const plan = await getLearningPlan(userId, today, availableMinutes, limit + excludeLessonIds.length);
  const excluded = new Set(excludeLessonIds);
  const recommendations = plan.recommendations.filter((r) => !excluded.has(r.lessonId)).slice(0, limit);
  const foundationPath = plan.path ? foundationPaths(availablePaths()).some((p) => p.key === plan.path!.key) : false;
  return (
    <Card>
      <CardHeader
        title={title}
        description={
          plan.path ? `ทุกข้อมีเหตุผลกำกับ · เส้นทางปัจจุบัน: ${plan.path.title}` : "ทุกข้อมีเหตุผลกำกับ — เลือกเรียนบทอื่นได้เสมอ"
        }
        action={
          <Link href={foundationPath ? "/paths/foundation" : "/paths/roadmap"} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            {foundationPath ? "เส้นทางรากฐาน" : "แผนที่การเรียน"} <ArrowRight />
          </Link>
        }
      />
      <CardBody className="flex flex-col gap-3">
        {recommendations.length === 0 ? (
          <EmptyState
            title="ยังไม่มีคำแนะนำที่เหมาะสม"
            description="ตั้งเป้าหมายหรือเลือกเส้นทางในแผนที่การเรียน หรือเลือกบทเรียนจากหลักสูตรได้ตามสนใจ"
          />
        ) : (
          recommendations.map((r) => {
            const l = registry.lessons[r.lessonId];
            const d = l ? getDiscipline(l.disciplineId) : undefined;
            return (
              <Link
                key={`${r.kind}:${r.lessonId}`}
                href={r.href}
                className="group flex items-start gap-3 rounded-xl border border-border/85 bg-bg/45 px-4 py-3 transition-colors hover:border-accent/45 hover:bg-elevated/55"
              >
                <Compass className="mt-0.5 size-4 shrink-0 text-accent/80" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={r.kind === "review" ? "info" : r.kind === "prerequisite" ? "warning" : "accent"}>{RECOMMENDATION_LABEL[r.kind]}</Badge>
                    <span className="min-w-0 break-words text-sm font-medium text-text group-hover:text-accent-strong">{l?.titleTh ?? r.lessonId}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{r.reason}</p>
                  {d ? <p className="mt-0.5 text-[11px] text-muted/80">{d.titleTh}</p> : null}
                </div>
              </Link>
            );
          })
        )}
        {plan.gaps.length > 0 ? (
          <div className="rounded-xl border border-warning/30 bg-warning/5 px-4 py-3 text-xs">
            <p className="font-medium text-warning">พื้นฐานที่ยังขาด · Foundation Gaps</p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {plan.gaps.slice(0, 3).map((g) => (
                <li key={g.lessonId}>
                  <Link href={`/lessons/${g.lessonId}`} className="text-text underline decoration-warning/50 underline-offset-4 hover:text-accent">
                    {registry.lessons[g.lessonId]?.titleTh}
                  </Link>{" "}
                  <span className="text-muted">— จำเป็นสำหรับ {g.blocks.map((b) => registry.lessons[b]?.titleTh).join(", ")}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {learning.status !== "complete" ? <p className="text-[11px] text-muted/80">{LEARNING_STATUS_LABEL[learning.status]}</p> : null}
      </CardBody>
    </Card>
  );
}
