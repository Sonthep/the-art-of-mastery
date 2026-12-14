import Link from "next/link";
import { and, desc, eq, gte } from "drizzle-orm";
import { ArrowRight, CheckCircle2, Circle, Play } from "lucide-react";
import { getDisciplines, publishedLessons, registry } from "@/lib/content/registry";
import { MASTERY_LEVELS, trainingTypeLabel } from "@/lib/domain/constants";
import { planTotals } from "@/lib/domain/planner";
import { getDb, schema } from "@/lib/server/db";
import {
  countDueCards,
  getBookmarkSet,
  getLatestMastery,
  getProgressMap,
  getStreak,
  getTrainingMinutesByDay,
  recommendNext,
} from "@/lib/server/data";
import { evaluateMilestones } from "@/lib/server/milestones";
import { getPlanForDate } from "@/lib/server/planner";
import { getContext } from "@/lib/server/user-settings";
import { addDays, formatDate, formatDateTime, formatMinutes } from "@/lib/utils/dates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader, ProgressBar, Stat } from "@/components/ui/misc";
import { DisciplineIcon } from "@/components/discipline-icon";

export default async function DashboardPage() {
  const { user, settings, today } = await getContext();
  const db = getDb();
  const weekStart = addDays(today, -6);

  const [progress, streak, dueCount, minutesByDay, plan, latestMastery, bookmarks, recentSessions, activeSession, recentJournal, milestones] =
    await Promise.all([
      getProgressMap(user.id),
      getStreak(user.id, today),
      countDueCards(user.id, today),
      getTrainingMinutesByDay(user.id, weekStart, today),
      getPlanForDate(user.id, today),
      getLatestMastery(user.id),
      getBookmarkSet(user.id, "lesson"),
      db
        .select()
        .from(schema.trainingSessions)
        .where(and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "completed")))
        .orderBy(desc(schema.trainingSessions.startedAt))
        .limit(5),
      db.query.trainingSessions.findFirst({
        where: and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "active")),
      }),
      db
        .select()
        .from(schema.journalEntries)
        .where(and(eq(schema.journalEntries.userId, user.id), gte(schema.journalEntries.entryDate, addDays(today, -30))))
        .orderBy(desc(schema.journalEntries.entryDate), desc(schema.journalEntries.createdAt))
        .limit(3),
      db.select().from(schema.milestones).where(eq(schema.milestones.userId, user.id)).orderBy(desc(schema.milestones.achievedAt)).limit(4),
    ]);

  await evaluateMilestones(user.id, streak.longest);

  const todayMinutes = minutesByDay.get(today) ?? 0;
  const weekMinutes = [...minutesByDay.values()].reduce((s, m) => s + m, 0);
  const published = publishedLessons();
  const completedCount = [...progress.values()].filter((p) => p.status === "completed" && registry.lessons[p.lessonId]).length;
  const recommended = recommendNext(progress, 3);
  const totals = plan ? planTotals(plan.items) : null;
  const bookmarkedLessons = [...bookmarks].map((id) => registry.lessons[id]).filter(Boolean).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow={formatDate(today)}
        title="แดชบอร์ด"
        description="ภาพรวมการฝึกของคุณจากข้อมูลที่บันทึกจริง — ไม่มีตัวเลขสมมติ"
        actions={
          <>
            <Link href="/training" className={buttonVariants({ variant: "primary" })}>
              <Play /> เริ่มฝึก
            </Link>
            <Link href="/review" className={buttonVariants({ variant: "secondary" })}>
              ทบทวน {dueCount > 0 ? <Badge tone="accent">{dueCount}</Badge> : null}
            </Link>
          </>
        }
      />

      {activeSession ? (
        <Link
          href={`/training/session/${activeSession.id}`}
          className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-accent/40 bg-accent/5 px-5 py-4"
        >
          <div>
            <p className="text-xs text-accent">เซสชันที่กำลังดำเนินอยู่</p>
            <p className="mt-0.5 text-sm text-text">
              {activeSession.title} · {trainingTypeLabel(activeSession.trainingType)}
            </p>
          </div>
          <ArrowRight className="size-4 text-accent" />
        </Link>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="ฝึกวันนี้"
          value={formatMinutes(todayMinutes)}
          hint={`เป้าหมาย ${formatMinutes(settings.dailyTargetMinutes)}`}
        />
        <Stat label="ฝึกต่อเนื่อง" value={`${streak.current} วัน`} hint={`สูงสุด ${streak.longest} วัน`} />
        <Stat label="การ์ดถึงกำหนด" value={dueCount} hint="ทบทวนแบบเว้นระยะ" />
        <Stat label="บทเรียนที่จบ" value={`${completedCount}`} hint={`จาก ${published.length} บทที่พร้อมเรียน`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader
              title="แผนวันนี้ · Today's Plan"
              description={totals ? `${totals.completedCount}/${totals.total} รายการ · ${formatMinutes(totals.planned)}` : undefined}
              action={
                <Link href="/planner" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  เปิดแผน <ArrowRight />
                </Link>
              }
            />
            <CardBody>
              {!plan ? (
                <EmptyState
                  title="ยังไม่มีแผนสำหรับวันนี้"
                  description="สร้างแผนจากเทมเพลตเริ่มต้น 60 นาที (ทฤษฎี 15 · วิเคราะห์ 10 · ปฏิบัติ 25 · สะท้อนคิด 10) หรือเทมเพลตของคุณ"
                  action={
                    <Link href="/planner" className={buttonVariants({ variant: "primary", size: "sm" })}>
                      วางแผนวันนี้
                    </Link>
                  }
                />
              ) : plan.isRestDay ? (
                <p className="text-sm text-muted">วันนี้เป็นวันพัก — การพักเป็นส่วนหนึ่งของการฝึก</p>
              ) : (
                <>
                  <ProgressBar value={totals?.percent ?? 0} className="mb-4" />
                  <ul className="flex flex-col divide-y divide-border">
                    {plan.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                        {item.completed ? (
                          <CheckCircle2 className="size-4 shrink-0 text-success" />
                        ) : (
                          <Circle className="size-4 shrink-0 text-muted" />
                        )}
                        <span className={item.completed ? "flex-1 text-muted line-through" : "flex-1 text-text"}>{item.title}</span>
                        <span className="text-xs text-muted">{item.plannedMinutes} นาที</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="เรียนต่อ · Recommended Next"
              description="บทเรียนที่ค้างอยู่ก่อน แล้วจึงบทที่พื้นฐานครบแล้ว"
              action={
                <Link href="/curriculum" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  หลักสูตร <ArrowRight />
                </Link>
              }
            />
            <CardBody className="flex flex-col gap-3">
              {recommended.length === 0 ? (
                <EmptyState title="คุณเรียนครบทุกบทที่พร้อมแล้ว" description="บทเรียนใหม่จะปรากฏเมื่อเนื้อหาถูกเผยแพร่" />
              ) : (
                recommended.map((l) => {
                  const p = progress.get(l.id);
                  const d = registry.disciplines.find((x) => x.id === l.disciplineId);
                  return (
                    <Link
                      key={l.id}
                      href={`/lessons/${l.id}`}
                      className="group flex items-center gap-4 rounded-lg border border-border px-4 py-3 transition-colors hover:border-accent/40"
                    >
                      <DisciplineIcon name={d?.icon ?? "BookOpen"} className="size-5 shrink-0 text-accent" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-text">{l.titleTh}</p>
                        <p className="truncate text-xs text-muted">
                          {d?.titleTh} · {l.title} · {l.estimatedMinutes} นาที
                        </p>
                        {p ? <ProgressBar value={p.progressPercent} className="mt-2" /> : null}
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-muted group-hover:text-accent" />
                    </Link>
                  );
                })
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="การฝึกล่าสุด · Recent Training" description={`7 วันที่ผ่านมา ${formatMinutes(weekMinutes)}`} />
            <CardBody>
              {recentSessions.length === 0 ? (
                <EmptyState title="ยังไม่มีเซสชันที่บันทึก" description="เริ่มเซสชันใน Training Ground เพื่อสะสมหลักฐานการฝึก" />
              ) : (
                <ul className="flex flex-col divide-y divide-border">
                  {recentSessions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate text-text">{s.title}</p>
                        <p className="text-xs text-muted">
                          {trainingTypeLabel(s.trainingType)} · {formatDateTime(s.startedAt, settings.timezone)}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-muted">{formatMinutes(s.durationSeconds / 60)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader
              title="ระดับความเชี่ยวชาญ"
              description="จากการประเมินตนเองพร้อมหลักฐาน — ไม่ใช่จากการเรียนจบ"
              action={
                <Link href="/progress/mastery" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  <ArrowRight />
                </Link>
              }
            />
            <CardBody className="flex flex-col gap-2.5">
              {getDisciplines().map((d) => {
                const level = latestMastery.get(d.id)?.level ?? 0;
                return (
                  <div key={d.id} className="flex items-center gap-3 text-xs">
                    <DisciplineIcon name={d.icon} className="size-3.5 shrink-0 text-muted" />
                    <span className="w-28 truncate text-text">{d.titleTh}</span>
                    <div className="flex flex-1 gap-0.5" aria-label={`Level ${level}`}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span key={n} className={n <= level ? "h-1.5 flex-1 rounded-sm bg-accent" : "h-1.5 flex-1 rounded-sm bg-elevated"} />
                      ))}
                    </div>
                    <span className="w-4 text-right text-muted">{level}</span>
                  </div>
                );
              })}
              <p className="mt-2 text-[11px] text-muted">
                {MASTERY_LEVELS.map((m) => `${m.level} ${m.labelTh}`).join(" · ")}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="บันทึกล่าสุด" action={<Link href="/journal" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowRight /></Link>} />
            <CardBody>
              {recentJournal.length === 0 ? (
                <p className="text-xs text-muted">ยังไม่มีบันทึกใน 30 วันที่ผ่านมา</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {recentJournal.map((j) => (
                    <li key={j.id}>
                      <Link href={`/journal/${j.id}`} className="block rounded-md px-2 py-1.5 hover:bg-elevated">
                        <p className="truncate text-sm text-text">{j.title}</p>
                        <p className="text-[11px] text-muted">{formatDate(j.entryDate)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {bookmarkedLessons.length > 0 ? (
            <Card>
              <CardHeader title="บทเรียนที่บุ๊กมาร์ก" />
              <CardBody className="flex flex-col gap-1">
                {bookmarkedLessons.map((l) => (
                  <Link key={l!.id} href={`/lessons/${l!.id}`} className="truncate rounded-md px-2 py-1.5 text-sm text-text hover:bg-elevated">
                    {l!.titleTh}
                  </Link>
                ))}
              </CardBody>
            </Card>
          ) : null}

          <Card>
            <CardHeader title="หมุดหมาย · Milestones" action={<Link href="/progress" className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowRight /></Link>} />
            <CardBody>
              {milestones.length === 0 ? (
                <p className="text-xs text-muted">หมุดหมายจะถูกบันทึกอัตโนมัติจากกิจกรรมจริงของคุณ</p>
              ) : (
                <ul className="flex flex-col gap-2 text-sm">
                  {milestones.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2">
                      <span className="text-text">{m.title}</span>
                      <span className="text-[11px] text-muted">{formatDateTime(m.achievedAt, settings.timezone)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
