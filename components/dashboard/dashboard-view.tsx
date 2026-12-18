import Link from "next/link";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import {
  ArrowRight,
  BookCheck,
  Bookmark,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Dumbbell,
  Flag,
  Flame,
  GitMerge,
  Landmark,
  Layers,
  NotebookPen,
  Play,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";
import { getDisciplines, isReadable, readableLessons, registry } from "@/lib/content/registry";
import type { RegistryLesson } from "@/lib/content/schema";
import { MASTERY_LEVELS, trainingTypeLabel } from "@/lib/domain/constants";
import { planTotals } from "@/lib/domain/planner";
import { quoteForDate } from "@/lib/domain/quotes";
import { foundationPaths } from "@/lib/learning/foundation";
import { availablePaths } from "@/lib/learning/runtime";
import { createPlan, togglePlanItem } from "@/lib/actions/planner";
import { getDb, schema } from "@/lib/server/db";
import {
  countDueCards,
  getActiveDays,
  getBookmarkSet,
  getLatestMastery,
  getProgressMap,
  getStreak,
  getTrainingMinutesByDay,
} from "@/lib/server/data";
import { MILESTONES, evaluateMilestones } from "@/lib/server/milestones";
import { getPlanForDate } from "@/lib/server/planner";
import { getContext } from "@/lib/server/user-settings";
import { addDays, formatDate, formatDateTime, formatMinutes } from "@/lib/utils/dates";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ProgressBar } from "@/components/ui/misc";
import { DisciplineIcon } from "@/components/discipline-icon";
import { RecommendedNextCard } from "@/components/learning/recommended-next-card";
import { SkillsToPracticeCard } from "@/components/learning/skills-to-practice-card";
import { CrossDisciplinaryCard } from "@/components/learning/cross-disciplinary-card";
import { LaurelCorner } from "@/components/brand/sacred-geometry";

function greetingNameFor(displayName: string | null, email: string): string {
  if (displayName && displayName.trim().length > 0) return displayName.trim();
  const local = email.split("@")[0]?.trim();
  if (local && local !== "owner" && local !== "dev") return local;
  return "ผู้ฝึกตน";
}

function shortDayLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  return new Intl.DateTimeFormat("th-TH", { weekday: "short", timeZone: "UTC" }).format(dt);
}

export async function DashboardView() {
  const { user, settings, today } = await getContext();
  const db = getDb();
  const weekStart = addDays(today, -6);

  const [
    progress,
    streak,
    dueCount,
    minutesByDay,
    weekActiveDays,
    plan,
    latestMastery,
    evidenceCountsRaw,
    bookmarks,
    recentSessions,
    activeSession,
    recentJournal,
    recordedMilestones,
  ] = await Promise.all([
    getProgressMap(user.id),
    getStreak(user.id, today),
    countDueCards(user.id, today),
    getTrainingMinutesByDay(user.id, weekStart, today),
    getActiveDays(user.id, weekStart),
    getPlanForDate(user.id, today),
    getLatestMastery(user.id),
    db
      .select({
        disciplineId: schema.masteryEvidence.disciplineId,
        n: sql<number>`count(*)`,
      })
      .from(schema.masteryEvidence)
      .where(eq(schema.masteryEvidence.userId, user.id))
      .groupBy(schema.masteryEvidence.disciplineId),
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
      .limit(4),
    db
      .select()
      .from(schema.milestones)
      .where(eq(schema.milestones.userId, user.id))
      .orderBy(desc(schema.milestones.achievedAt)),
  ]);

  await evaluateMilestones(user.id, streak.longest);

  const evidenceCountByDiscipline = new Map(evidenceCountsRaw.map((r) => [r.disciplineId, Number(r.n ?? 0)]));

  // Metrics (100% real data)
  const todayMinutes = minutesByDay.get(today) ?? 0;
  const weekMinutes = [...minutesByDay.values()].reduce((s, m) => s + m, 0);
  const dailyTargetPct =
    settings.dailyTargetMinutes > 0 ? Math.min(100, Math.round((todayMinutes / settings.dailyTargetMinutes) * 100)) : 0;

  const weeklyTargetDays = Math.max(1, 7 - settings.restDays.length);
  const activeWeekDayCount = [...weekActiveDays].filter((d) => d >= weekStart && d <= today).length;
  const weeklyGoalPct = Math.min(100, Math.round((activeWeekDayCount / weeklyTargetDays) * 100));

  const readable = readableLessons();
  const completedRows = [...progress.values()]
    .filter((p) => p.status === "completed" && registry.lessons[p.lessonId])
    .sort((a, b) => (b.completedAt ?? b.lastReadAt).localeCompare(a.completedAt ?? a.lastReadAt));
  const completedCount = completedRows.length;
  const curriculumPct = readable.length > 0 ? Math.round((completedCount / readable.length) * 100) : 0;

  // Continue Learning (in-progress lessons)
  const inProgressLessons = [...progress.values()]
    .filter((p) => p.status !== "completed")
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt))
    .map((p) => ({ progress: p, lesson: registry.lessons[p.lessonId] }))
    .filter((x): x is { progress: typeof x.progress; lesson: RegistryLesson } => Boolean(x.lesson && isReadable(x.lesson)))
    .slice(0, 3);

  const hasFoundationPath = foundationPaths(availablePaths()).length > 0;

  const totals = plan ? planTotals(plan.items) : null;
  const bookmarkedLessons = [...bookmarks].map((id) => registry.lessons[id]).filter(Boolean).slice(0, 5);
  const dailyQuote = quoteForDate(today);
  const greetingName = greetingNameFor(user.displayName, user.email);

  // Weekly 7-day activity strip
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekStart, i);
    const mins = minutesByDay.get(date) ?? 0;
    return { date, label: shortDayLabel(date), mins, isToday: date === today };
  });
  const maxWeekMin = Math.max(settings.dailyTargetMinutes, ...weekDays.map((d) => d.mins), 30);

  // Milestones timeline (automatic milestones status)
  const achievedKeys = new Set(recordedMilestones.map((m) => m.metricKey).filter(Boolean));
  const featuredMilestones = MILESTONES.slice(0, 5);
  const totalAchieved = recordedMilestones.length;

  const disciplines = getDisciplines();
  const assessedDisciplines = disciplines.filter((d) => latestMastery.has(d.id)).length;

  return (
    <div className="animate-wisdom-fade mx-auto max-w-6xl px-4 pb-14 pt-4 sm:px-6 lg:pt-6">
      {/* ==================== SECTION 1 — COMPACT CINEMATIC PERSONAL WELCOME ==================== */}
      <section className="surface-elevated relative overflow-hidden rounded-2xl border border-accent/25 bg-[#11120f]">
        <img
          src="/images/hero-sanctuary.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 h-full w-full object-cover object-[78%_28%] opacity-38 sm:w-3/4 lg:w-3/5"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(17,18,15,0.98) 0%, rgba(17,18,15,0.92) 48%, rgba(17,18,15,0.58) 78%, rgba(17,18,15,0.72) 100%), linear-gradient(180deg, rgba(17,18,15,0.25) 0%, rgba(17,18,15,0.55) 100%)",
          }}
        />

        <div className="relative z-10 flex min-h-[172px] flex-col justify-between gap-4 px-5 py-5 sm:min-h-[192px] sm:px-7 sm:py-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#d6c39e]">
              <span>Welcome Back</span>
              <span className="text-[#b8a17a]/45" aria-hidden>·</span>
              <span className="font-normal tracking-[0.12em] text-[#c7c1b3]">{formatDate(today)}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="font-serif text-3xl font-medium tracking-tight text-[#eae5d8] sm:text-4xl">
                สวัสดี, {greetingName}
              </h1>
              <h2 className="rounded-full border border-[#b8a17a]/30 bg-[#181a15]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#d6c39e]">
                แดชบอร์ด
              </h2>
            </div>

            <p className="mt-2.5 max-w-xl font-serif text-sm italic leading-relaxed text-[#d6c39e]/90 sm:text-base">
              — “{dailyQuote.text}”{" "}
              <span className="not-italic text-xs text-[#a39e90]">({dailyQuote.author})</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/sanctuary"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#b8a17a]/40 bg-[#181a15]/85 px-3.5 text-xs font-medium text-[#d6c39e] backdrop-blur-xs transition-colors hover:border-[#d6c39e] hover:bg-[#242620]"
            >
              <Landmark className="size-3.5" />
              วิหารแห่งปัญญา
            </Link>
            <Link
              href="/planner"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border/80 bg-[#181a15]/80 px-3.5 text-xs font-medium text-[#eae5d8] backdrop-blur-xs transition-colors hover:border-[#b8a17a]/50"
            >
              <CalendarCheck className="size-3.5 text-[#b8a17a]" />
              วางแผนวันนี้
            </Link>
          </div>
        </div>
      </section>

      {/* Active training session alert */}
      {activeSession ? (
        <Link
          href={`/training/session/${activeSession.id}`}
          className="surface-card group mt-4 flex items-center justify-between gap-4 rounded-xl border border-accent/50 bg-gradient-to-r from-accent/14 via-accent/6 to-surface px-5 py-3.5 transition-all hover:border-accent"
        >
          <div className="flex items-center gap-3.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/18 text-accent-strong">
              <Play className="size-4 fill-accent-strong" />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-strong">
                เซสชันที่กำลังดำเนินอยู่
              </p>
              <p className="mt-0.5 text-sm font-medium text-text">
                {activeSession.title} ·{" "}
                <span className="font-normal text-muted">{trainingTypeLabel(activeSession.trainingType)}</span>
              </p>
            </div>
          </div>
          <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
        </Link>
      ) : null}

      {/* ==================== SECTION 2 — PERSONAL METRICS (REAL DATA) ==================== */}
      <section aria-label="Personal Metrics" className="mt-6 grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
        <Link
          href="/training"
          className="surface-card group relative overflow-hidden rounded-2xl border border-border/90 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/50"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">เวลาฝึกวันนี้</p>
            <Clock className="size-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-text">
            {formatMinutes(todayMinutes)}
          </p>
          <ProgressBar value={dailyTargetPct} className="mt-2.5" />
          <p className="mt-1.5 text-[11px] text-muted">
            เป้า {formatMinutes(settings.dailyTargetMinutes)} ({dailyTargetPct}%)
          </p>
        </Link>

        <Link
          href="/progress"
          className="surface-card group relative overflow-hidden rounded-2xl border border-accent/25 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/55"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">ฝึกต่อเนื่อง</p>
            <Flame className="size-4 text-accent-strong" />
          </div>
          <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-text">
            {streak.current} วัน
          </p>
          <p className="mt-3 text-[11px] text-muted">สถิติสูงสุด {streak.longest} วัน</p>
          <LaurelCorner className="absolute right-0.5 bottom-0 h-10 w-16 opacity-60" />
        </Link>

        <Link
          href="/progress"
          className="surface-card group relative overflow-hidden rounded-2xl border border-border/90 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/50"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">เป้าหมายรายสัปดาห์</p>
            <Target className="size-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-text">
            {activeWeekDayCount} / {weeklyTargetDays} วัน
          </p>
          <ProgressBar value={weeklyGoalPct} className="mt-2.5" />
          <p className="mt-1.5 text-[11px] text-muted">
            7 วันรวม {formatMinutes(weekMinutes)} ({weeklyGoalPct}%)
          </p>
        </Link>

        <Link
          href="/curriculum"
          className="surface-card group relative overflow-hidden rounded-2xl border border-border/90 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/50"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">บทเรียนที่ศึกษาแล้ว</p>
            <BookCheck className="size-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-text">
            {completedCount} <span className="text-base font-normal text-muted">/ {readable.length}</span>
          </p>
          <ProgressBar value={curriculumPct} className="mt-2.5" />
          <p className="mt-1.5 text-[11px] text-muted">ความคืบหน้าหลักสูตร {curriculumPct}%</p>
        </Link>

        <Link
          href="/review"
          className="surface-card group relative col-span-2 overflow-hidden rounded-2xl border border-border/90 bg-surface/95 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/50 md:col-span-1"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">ถึงกำหนดทบทวน</p>
            <Layers className="size-4 text-accent" />
          </div>
          <p className="mt-2 font-serif text-2xl font-semibold tabular-nums text-text">
            {dueCount} <span className="text-sm font-normal text-muted">รายการ</span>
          </p>
          <p className="mt-3 text-[11px] text-muted">
            {dueCount > 0 ? "พร้อมทบทวนแบบเว้นระยะ" : "ครบถ้วนแล้วสำหรับวันนี้"}
          </p>
        </Link>
      </section>

      {/* ==================== MAIN OPERATIONAL WORKSPACE ==================== */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* LEFT PRIMARY COLUMN (Today's Plan + Mastery Progress) */}
        <div className="flex flex-col gap-6 lg:col-span-7">
          {/* ==================== SECTION 3 — TODAY'S PLAN ==================== */}
          <Card className="relative overflow-hidden border-accent/25">
            <img
              src="/images/quote-mountains.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-36 w-full object-cover object-bottom opacity-[0.07]"
            />
            <CardHeader
              title={
                <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                  <CalendarCheck className="size-4 text-accent" />
                  แผนวันนี้ · Today&apos;s Plan
                </span>
              }
              description={
                totals
                  ? `${totals.completedCount}/${totals.total} กิจกรรมเสร็จแล้ว · ใช้จริง ${formatMinutes(totals.actual)} / แผน ${formatMinutes(totals.planned)}`
                  : "จัดโครงสร้างการเรียนและฝึกฝนประจำวันให้ชัดเจน"
              }
              action={
                <Link href="/planner" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  ดูแผนเต็ม <ArrowRight />
                </Link>
              }
            />
            <CardBody className="relative z-10">
              {!plan ? (
                <EmptyState
                  title="ยังไม่มีแผนสำหรับวันนี้"
                  description="สร้างแผนจากเทมเพลตเริ่มต้นของคุณ (ทฤษฎี · วิเคราะห์ · ฝึกปฏิบัติ · สะท้อนคิด) หรือกำหนดเองในหน้า Daily Planner"
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <form action={createPlan}>
                        <input type="hidden" name="date" value={today} />
                        <input type="hidden" name="returnTo" value="/dashboard" />
                        <button type="submit" className={buttonVariants({ variant: "primary", size: "sm" })}>
                          <Plus className="size-4" />
                          สร้างแผนวันนี้ทันที
                        </button>
                      </form>
                      <Link href="/planner" className={buttonVariants({ variant: "outline", size: "sm" })}>
                        ปรับแต่งใน Daily Planner
                      </Link>
                    </div>
                  }
                />
              ) : plan.isRestDay ? (
                <div className="rounded-xl border border-sage/35 bg-sage/10 px-4 py-4 text-sm text-text">
                  <p className="font-medium text-accent-strong">วันนี้เป็นวันพัก · Rest Day</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    การพักผ่อนและใคร่ครวญอย่างมีสติเป็นส่วนหนึ่งของการสร้างความเชี่ยวชาญระยะยาว
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-4 flex items-center gap-3">
                    <ProgressBar value={totals?.percent ?? 0} className="h-2 flex-1" />
                    <span className="font-mono text-xs font-medium tabular-nums text-accent-strong">
                      {Math.round(totals?.percent ?? 0)}%
                    </span>
                  </div>

                  <ul className="divide-y divide-border/75 rounded-xl border border-border/80 bg-bg/55 px-3.5">
                    {plan.items.map((item) => {
                      const actual = item.actualMinutes ?? (item.completed ? item.plannedMinutes : 0);
                      const quickHref = item.lessonId
                        ? `/lessons/${item.lessonId}`
                        : item.exerciseId
                          ? `/training/exercise/${item.exerciseId}`
                          : "/training";
                      const quickLabel = item.lessonId ? "เปิดบทเรียน" : item.exerciseId ? "ทำแบบฝึก" : "ฝึก";

                      return (
                        <li key={item.id} className="flex items-center gap-3 py-3 text-sm">
                          <form action={togglePlanItem}>
                            <input type="hidden" name="id" value={item.id} />
                            <input type="hidden" name="returnTo" value="/dashboard" />
                            <button
                              type="submit"
                              aria-label={item.completed ? "ยกเลิกเครื่องหมายเสร็จ" : "ทำเครื่องหมายว่าเสร็จ"}
                              className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-accent cursor-pointer"
                            >
                              {item.completed ? (
                                <CheckCircle2 className="size-4.5 text-success" />
                              ) : (
                                <Circle className="size-4.5 text-muted/75" />
                              )}
                            </button>
                          </form>

                          <div className="min-w-0 flex-1">
                            <p className={item.completed ? "truncate text-muted line-through" : "truncate font-medium text-text"}>
                              {item.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-muted">
                              {trainingTypeLabel(item.category)}
                              {item.scheduledTime ? ` · ${item.scheduledTime}` : ""}
                            </p>
                          </div>

                          <span className="shrink-0 rounded-md bg-elevated/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted">
                            {actual} / {item.plannedMinutes} นาที
                          </span>

                          <Link
                            href={quickHref}
                            className="hidden shrink-0 rounded-md border border-border/80 px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:border-accent/45 hover:text-accent-strong sm:inline-flex"
                          >
                            {quickLabel}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}

              {/* Primary CTA */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href={activeSession ? `/training/session/${activeSession.id}` : "/training"}
                  className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#d6c39e] to-[#b8a17a] px-6 text-sm font-semibold text-[#11120f] shadow-[0_6px_22px_-8px_rgba(184,161,122,0.5)] transition-all duration-150 hover:brightness-105 active:scale-[0.985] sm:w-auto sm:min-w-64"
                >
                  <Play className="size-4 fill-[#11120f]" />
                  {activeSession ? "กลับสู่เซสชันที่กำลังฝึก" : "เริ่มฝึกฝนวันนี้ — Start Today's Training"}
                </Link>
              </div>
            </CardBody>
          </Card>

          {/* ==================== SECTION 3b — SKILLS TO PRACTICE ==================== */}
          {/* From assessment results and goals: failed checks to retry, studied lessons still missing practical evidence. */}
          <SkillsToPracticeCard
            userId={user.id}
            limit={3}
            title={
              <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                <Dumbbell className="size-4 text-accent" />
                ทักษะที่ควรฝึก · Skills to Practice
              </span>
            }
          />

          {/* ==================== SECTION 6 — MASTERY PROGRESS (ALL 13 DISCIPLINES) ==================== */}
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                  <Compass className="size-4 text-accent" />
                  ความเชี่ยวชาญทั้ง {disciplines.length} ศาสตร์ · Mastery Progress
                </span>
              }
              description={`ประเมินแล้ว ${assessedDisciplines}/${disciplines.length} ศาสตร์ · อิงจากการประเมินตนเองพร้อมหลักฐานการปฏิบัติจริงเท่านั้น`}
              action={
                <Link href="/progress/mastery" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  ประเมินความเชี่ยวชาญ <ArrowRight />
                </Link>
              }
            />
            <CardBody className="flex flex-col gap-2">
              {disciplines.map((d) => {
                const assessment = latestMastery.get(d.id);
                const level = assessment?.level ?? 0;
                const levelMeta = MASTERY_LEVELS.find((m) => m.level === level);
                const evidenceCount = evidenceCountByDiscipline.get(d.id) ?? 0;
                const hasAssessmentEvidence = Boolean(
                  assessment?.practicalPerformance || assessment?.realWorldApplications,
                );

                return (
                  <Link
                    key={d.id}
                    href={`/progress/mastery?discipline=${d.id}`}
                    className="group flex flex-col gap-2 rounded-xl border border-border/60 bg-bg/35 px-3.5 py-2.5 transition-all hover:border-accent/45 hover:bg-elevated/55 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-elevated/70 text-muted transition-colors group-hover:border-accent/40 group-hover:text-accent">
                        <DisciplineIcon name={d.icon} className="size-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-text group-hover:text-accent-strong">
                          {d.titleTh}
                        </p>
                        <p className="truncate text-[10.5px] text-muted">
                          {assessment
                            ? `ประเมินล่าสุด ${formatDate(assessment.assessedAt.slice(0, 10))}`
                            : "ยังไม่ได้ประเมิน"}
                          {evidenceCount > 0 || hasAssessmentEvidence
                            ? ` · หลักฐาน ${evidenceCount + (hasAssessmentEvidence ? 1 : 0)} รายการ`
                            : " · ยังไม่มีหลักฐานปฏิบัติ"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 sm:w-48 sm:shrink-0">
                      <div className="flex flex-1 gap-1" aria-label={`Level ${level} of 5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <span
                            key={n}
                            className={
                              n <= level
                                ? "h-1.5 flex-1 rounded-full bg-gradient-to-r from-accent to-accent-strong"
                                : "h-1.5 flex-1 rounded-full bg-elevated"
                            }
                          />
                        ))}
                      </div>
                      <span className="w-16 shrink-0 text-right font-mono text-[11px] text-accent">
                        Lv.{level} {levelMeta ? "" : ""}
                      </span>
                    </div>
                  </Link>
                );
              })}

              <p className="mt-2 border-t border-border/60 pt-2.5 text-[11px] leading-relaxed text-muted">
                {MASTERY_LEVELS.map((m) => `${m.level} ${m.labelTh}`).join(" · ")}
              </p>
            </CardBody>
          </Card>
        </div>

        {/* RIGHT SECONDARY COLUMN (Continue Learning, Recommended Next, Milestones & Recent Activity) */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* ==================== SECTION 4 — CONTINUE LEARNING ==================== */}
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                  <BookOpen className="size-4 text-accent" />
                  บทเรียนปัจจุบัน · Continue Learning
                </span>
              }
              action={
                <Link href="/curriculum" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  หลักสูตร <ArrowRight />
                </Link>
              }
            />
            <CardBody className="flex flex-col gap-3">
              {inProgressLessons.length === 0 ? (
                <EmptyState
                  title="ยังไม่มีบทเรียนที่กำลังศึกษาอยู่"
                  description="เลือกบทเรียนจากคำแนะนำด้านล่างหรือสำรวจหลักสูตรเพื่อเริ่มต้น"
                  action={
                    <Link
                      href={hasFoundationPath ? "/paths/foundation" : "/curriculum"}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      {hasFoundationPath ? "เริ่มเส้นทางรากฐาน" : "เริ่มบทเรียนแรก"}
                    </Link>
                  }
                />
              ) : (
                inProgressLessons.map(({ lesson, progress: p }) => {
                  const d = registry.disciplines.find((x) => x.id === lesson.disciplineId);
                  return (
                    <div
                      key={lesson.id}
                      className="rounded-xl border border-accent/25 bg-bg/50 p-4 transition-colors hover:border-accent/50"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent">
                          <DisciplineIcon name={d?.icon ?? "BookOpen"} className="size-4.5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-serif text-base font-medium text-text">{lesson.titleTh}</p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {d?.titleTh} · {lesson.estimatedMinutes} นาที
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-3">
                        <ProgressBar value={p.progressPercent} className="flex-1" />
                        <span className="font-mono text-[11px] tabular-nums text-accent-strong">
                          {p.progressPercent}%
                        </span>
                      </div>
                      <div className="mt-3 flex justify-end">
                        <Link
                          href={`/lessons/${lesson.id}`}
                          className={buttonVariants({ variant: "secondary", size: "sm" })}
                        >
                          เรียนต่อ <ArrowRight className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </CardBody>
          </Card>

          {/* ==================== SECTION 5 — RECOMMENDED NEXT ==================== */}
          {/* Learning-engine recommendations: each one carries its reason (review, path, prerequisite…). */}
          <RecommendedNextCard
            userId={user.id}
            today={today}
            availableMinutes={settings.dailyTargetMinutes > 0 ? Math.max(0, settings.dailyTargetMinutes - todayMinutes) : null}
            limit={3}
            excludeLessonIds={inProgressLessons.map((x) => x.lesson.id)}
            title={
              <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                <Sparkles className="size-4 text-accent" />
                เรียนต่อไป · Recommended Next
              </span>
            }
          />

          {/* ==================== SECTION 5b — CROSS-DISCIPLINARY APPLICATION ==================== */}
          {/* Integration exercises the learner is close to, and reviewed links from studied lessons into other disciplines. */}
          <CrossDisciplinaryCard
            userId={user.id}
            limit={3}
            title={
              <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                <GitMerge className="size-4 text-accent" />
                ประยุกต์ข้ามศาสตร์ · Cross-disciplinary
              </span>
            }
          />

          {/* ==================== SECTION 7 — MILESTONES & RECENT ACTIVITY ==================== */}
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2 font-serif text-lg font-medium text-text">
                  <Flag className="size-4 text-accent" />
                  หมุดหมาย · Milestones
                </span>
              }
              description={`${totalAchieved} หมุดหมายที่บรรลุจากกิจกรรมจริง`}
              action={
                <Link href="/progress" className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label="ดูหมุดหมายทั้งหมด">
                  ทั้งหมด <ArrowRight />
                </Link>
              }
            />
            <CardBody>
              {/* Visual 5-node milestone progression */}
              <div className="relative flex items-start justify-between gap-1 pt-1 pb-2">
                <div className="pointer-events-none absolute top-4 right-6 left-6 h-px bg-border" aria-hidden />
                {featuredMilestones.map((m) => {
                  const done = achievedKeys.has(m.key);
                  return (
                    <div key={m.key} className="relative z-10 flex w-1/5 flex-col items-center text-center">
                      <span
                        className={
                          done
                            ? "flex size-6 items-center justify-center rounded-full border border-accent bg-accent text-accent-ink shadow-[0_0_12px_rgba(184,161,122,0.45)]"
                            : "flex size-6 items-center justify-center rounded-full border border-border bg-elevated text-muted"
                        }
                      >
                        {done ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3" />}
                      </span>
                      <span
                        className={
                          done
                            ? "mt-2 line-clamp-2 text-[10px] font-medium leading-tight text-text"
                            : "mt-2 line-clamp-2 text-[10px] leading-tight text-muted"
                        }
                      >
                        {m.title}
                      </span>
                    </div>
                  );
                })}
              </div>

              {recordedMilestones.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-1.5 border-t border-border/65 pt-3 text-xs">
                  {recordedMilestones.slice(0, 3).map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-elevated/45 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 truncate text-text">
                        <Sparkles className="size-3 shrink-0 text-accent" />
                        <span className="truncate">{m.title}</span>
                      </span>
                      <span className="shrink-0 text-[10.5px] text-muted">
                        {formatDate(m.achievedAt.slice(0, 10))}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </CardBody>
          </Card>

          {/* Weekly Activity Strip */}
          <Card>
            <CardHeader
              title="กิจกรรมรายสัปดาห์ · Weekly Activity"
              description={`7 วันที่ผ่านมา รวม ${formatMinutes(weekMinutes)}`}
              action={
                <Link href="/progress" className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label="ดูสถิติรายสัปดาห์">
                  <ArrowRight />
                </Link>
              }
            />
            <CardBody>
              <div className="grid grid-cols-7 gap-2">
                {weekDays.map((day) => {
                  const pct = Math.min(100, Math.round((day.mins / maxWeekMin) * 100));
                  return (
                    <div key={day.date} className="flex flex-col items-center gap-1.5">
                      <div
                        className="flex h-16 w-full items-end rounded-lg bg-elevated/55 p-1"
                        title={`${formatDate(day.date)}: ${formatMinutes(day.mins)}`}
                      >
                        <div
                          className={
                            day.mins > 0
                              ? "w-full rounded-sm bg-gradient-to-t from-accent to-accent-strong transition-all"
                              : "h-0.5 w-full rounded-sm bg-border"
                          }
                          style={{ height: day.mins > 0 ? `${Math.max(14, pct)}%` : "2px" }}
                        />
                      </div>
                      <span className={day.isToday ? "text-[10.5px] font-semibold text-accent-strong" : "text-[10.5px] text-muted"}>
                        {day.label}
                      </span>
                      <span className="font-mono text-[9.5px] tabular-nums text-muted">
                        {day.mins > 0 ? `${day.mins}m` : "–"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardBody>
          </Card>

          {/* Recent Training & Completed Lessons */}
          <Card>
            <CardHeader
              title="การฝึกล่าสุด · Recent Training"
              action={
                <Link href="/training" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                  สนามฝึก <ArrowRight />
                </Link>
              }
            />
            <CardBody>
              {recentSessions.length === 0 ? (
                <p className="text-xs text-muted">ยังไม่มีเซสชันที่บันทึก — เริ่มเซสชันแรกในสนามฝึกเพื่อสะสมหลักฐาน</p>
              ) : (
                <ul className="flex flex-col divide-y divide-border/70">
                  {recentSessions.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-text">{s.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {trainingTypeLabel(s.trainingType)} · {formatDateTime(s.startedAt, settings.timezone)}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-md bg-elevated/80 px-2 py-0.5 font-mono text-xs tabular-nums text-muted">
                        {formatMinutes(s.durationSeconds / 60)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {completedRows.length > 0 ? (
                <div className="mt-4 border-t border-border/70 pt-3.5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    บทเรียนที่จบล่าสุด
                  </p>
                  <ul className="flex flex-col gap-1.5">
                    {completedRows.slice(0, 3).map((row) => {
                      const l = registry.lessons[row.lessonId]!;
                      return (
                        <li key={row.lessonId}>
                          <Link
                            href={`/lessons/${l.id}`}
                            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-elevated/70"
                          >
                            <span className="flex items-center gap-2 truncate text-text">
                              <CheckCircle2 className="size-3.5 shrink-0 text-success" />
                              <span className="truncate">{l.titleTh}</span>
                            </span>
                            {row.completedAt ? (
                              <span className="shrink-0 text-[10.5px] text-muted">
                                {formatDate(row.completedAt.slice(0, 10))}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </CardBody>
          </Card>

          {/* Journal Entries */}
          <Card>
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <NotebookPen className="size-4 text-accent" />
                  บันทึกล่าสุด · Journal
                </span>
              }
              action={
                <Link href="/journal/new" className={buttonVariants({ variant: "outline", size: "sm" })}>
                  เขียนบันทึก
                </Link>
              }
            />
            <CardBody>
              {recentJournal.length === 0 ? (
                <p className="text-xs text-muted">ยังไม่มีบันทึกใน 30 วันที่ผ่านมา</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {recentJournal.map((j) => (
                    <li key={j.id}>
                      <Link
                        href={`/journal/${j.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors hover:bg-elevated/75"
                      >
                        <span className="truncate text-sm font-medium text-text">{j.title}</span>
                        <Badge tone="neutral">{formatDate(j.entryDate)}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          {/* Bookmarked Lessons (preserved if present) */}
          {bookmarkedLessons.length > 0 ? (
            <Card>
              <CardHeader title="บทเรียนที่บุ๊กมาร์ก" />
              <CardBody className="flex flex-col gap-1">
                {bookmarkedLessons.map((l) => (
                  <Link
                    key={l!.id}
                    href={`/lessons/${l!.id}`}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-text transition-colors hover:bg-elevated/75"
                  >
                    <Bookmark className="size-3.5 shrink-0 fill-accent text-accent" />
                    <span className="truncate">{l!.titleTh}</span>
                  </Link>
                ))}
              </CardBody>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
