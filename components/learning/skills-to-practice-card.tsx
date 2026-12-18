import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Dumbbell, RotateCcw } from "lucide-react";
import { getDiscipline, registry } from "@/lib/content/registry";
import { getPracticePlan } from "@/lib/server/learning";
import { ASSESSMENT_KIND_LABEL, PRACTICE_KIND_LABEL } from "@/lib/learning/practice";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/misc";

/**
 * Dashboard "Skills to Practice": what to practise next, from assessment results and goals.
 * Each item names its activity and the reason for it. Loads its own data.
 */
export async function SkillsToPracticeCard({
  userId,
  title = "ทักษะที่ควรฝึก · Skills to Practice",
  limit = 4,
}: {
  userId: string;
  title?: ReactNode;
  limit?: number;
}) {
  const suggestions = await getPracticePlan(userId, limit);
  return (
    <Card>
      <CardHeader
        title={title}
        description="จากผลแบบประเมินและเป้าหมายของคุณ · ความเชี่ยวชาญระดับ 3 ขึ้นไปต้องมีผลงานแนบ"
        action={
          <Link href="/training" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            สนามฝึก <ArrowRight />
          </Link>
        }
      />
      <CardBody className="flex flex-col gap-3">
        {suggestions.length === 0 ? (
          <EmptyState
            title="ยังไม่มีทักษะที่ต้องฝึกตอนนี้"
            description="เมื่อเรียนจบบทหรือทำแบบประเมินแล้ว แบบฝึกที่ช่วยยืนยันการนำไปใช้จริงจะขึ้นที่นี่"
          />
        ) : (
          suggestions.map((s) => {
            const l = registry.lessons[s.lessonId];
            const d = l ? getDiscipline(l.disciplineId) : undefined;
            const activity =
              s.activity.type === "assessment"
                ? `แบบประเมิน: ${ASSESSMENT_KIND_LABEL[s.activity.assessmentKind] ?? s.activity.assessmentKind}`
                : `แบบฝึก: ${s.activity.title} · ${s.activity.estimatedMinutes} นาที`;
            const Icon = s.kind === "retry" ? RotateCcw : Dumbbell;
            return (
              <Link
                key={s.lessonId}
                href={s.href}
                className="group flex items-start gap-3 rounded-xl border border-border/85 bg-bg/45 px-4 py-3 transition-colors hover:border-accent/45 hover:bg-elevated/55"
              >
                <Icon className="mt-0.5 size-4 shrink-0 text-accent/80" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={s.kind === "retry" ? "warning" : "accent"}>{PRACTICE_KIND_LABEL[s.kind]}</Badge>
                    {s.goal ? <Badge tone="info">เป้าหมาย</Badge> : null}
                    <span className="min-w-0 break-words text-sm font-medium text-text group-hover:text-accent-strong">
                      {l?.titleTh ?? s.lessonId}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-text/85">{activity}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.reason}</p>
                  {d ? <p className="mt-0.5 text-[11px] text-muted/80">{d.titleTh}</p> : null}
                </div>
              </Link>
            );
          })
        )}
      </CardBody>
    </Card>
  );
}
