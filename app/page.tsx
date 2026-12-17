import Link from "next/link";
import { and, desc, eq, gte } from "drizzle-orm";
import { ArrowRight, BookCheck, Bookmark, CheckCircle2, Circle, Clock, Flame, Layers, Play, Sparkles } from "lucide-react";
import { disciplineStats, getDisciplines, readableLessons, registry } from "@/lib/content/registry";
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
import { EmptyState, ProgressBar, Stat } from "@/components/ui/misc";
import { DisciplineIcon } from "@/components/discipline-icon";
import {
  KnowledgeMapDiagram,
  LaurelCorner,
  MasteryEmblem,
  PathwayIcon,
  PillarEmblem,
} from "@/components/brand/sacred-geometry";

const THREE_PILLARS = [
  {
    kind: "self-knowledge" as const,
    title: "Self-Knowledge",
    titleTh: "รู้จักตน",
    description: "มองเห็นตนเองอย่างแจ่มชัด ทั้งความคิด แรงจูงใจ จุดแข็ง และข้อจำกัดของจิตใจ",
    href: "/curriculum/self-mastery",
  },
  {
    kind: "discipline" as const,
    title: "Discipline",
    titleTh: "วินัยและการฝึก",
    description: "บ่มเพาะอุปนิสัย ระบบการฝึกฝน และความมั่นคงภายในให้สอดคล้องกับคุณค่าที่ยึดถือ",
    href: "/training",
  },
  {
    kind: "transcendence" as const,
    title: "Transcendence",
    titleTh: "ปัญญาและความหมาย",
    description: "ก้าวข้ามกรอบอัตตา ขยายมุมมองข้ามศาสตร์ และใช้ชีวิตอย่างมีความหมายและคุณค่า",
    href: "/curriculum/wisdom",
  },
];

const SHOWCASE_CARDS = [
  {
    disciplineId: "wisdom",
    title: "Wisdom & Stoicism",
    titleTh: "ปัญญาและปรัชญา",
    tags: "RESILIENCE · VIRTUE · CLARITY",
    image: "/images/card-wisdom.jpg",
  },
  {
    disciplineId: "self-mastery",
    title: "Self-Mastery & Zen",
    titleTh: "การฝึกตนและสติ",
    tags: "PRESENCE · HABITS · DISCIPLINE",
    image: null as string | null,
  },
  {
    disciplineId: "thinking",
    title: "Critical Thinking",
    titleTh: "การคิดอย่างมีวิจารณญาณ",
    tags: "REASON · BIAS · BETTER JUDGMENT",
    image: "/images/card-thinking.jpg",
  },
  {
    disciplineId: "expression",
    title: "Rhetoric & Expression",
    titleTh: "วาทศิลป์และการสื่อสาร",
    tags: "PERSUASION · CRAFT · VOICE",
    image: "/images/card-expression.jpg",
  },
  {
    disciplineId: "strategy",
    title: "Strategy & Ethics",
    titleTh: "กลยุทธ์และการตัดสินใจ",
    tags: "GAME THEORY · RISK · CHARACTER",
    image: "/images/card-strategy.jpg",
  },
  {
    disciplineId: "learning",
    title: "Meta-Skills & Learning",
    titleTh: "ศาสตร์แห่งการเรียนรู้",
    tags: "MEMORY · FOCUS · ADAPTABILITY",
    image: "/images/card-learning.jpg",
  },
];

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
  const targetPct = settings.dailyTargetMinutes > 0 ? Math.min(100, Math.round((todayMinutes / settings.dailyTargetMinutes) * 100)) : 0;
  const readable = readableLessons();
  const completedCount = [...progress.values()].filter((p) => p.status === "completed" && registry.lessons[p.lessonId]).length;
  const recommended = recommendNext(progress, 3);
  const totals = plan ? planTotals(plan.items) : null;
  const bookmarkedLessons = [...bookmarks].map((id) => registry.lessons[id]).filter(Boolean).slice(0, 5);
  const pathways = registry.paths.slice(0, 2);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-5 sm:px-6 lg:pt-7">
      {/* ==================== 1. CLASSICAL EDITORIAL HERO ==================== */}
      <section className="surface-elevated relative overflow-hidden rounded-2xl border border-accent/25 bg-[#0c0d0a]">
        <img
          src="/images/hero-sanctuary.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center opacity-70"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 52% 85% at 50% 50%, rgba(12,13,10,0.82) 0%, rgba(12,13,10,0.42) 60%, rgba(12,13,10,0.72) 100%), linear-gradient(180deg, rgba(12,13,10,0.5) 0%, rgba(12,13,10,0.2) 50%, rgba(12,13,10,0.92) 100%)",
          }}
        />
        <div className="relative z-10 flex flex-col items-center px-6 py-12 text-center sm:px-10 sm:py-16 lg:py-20">
          <MasteryEmblem showRays className="mb-5 size-20 text-[#d8c18b] drop-shadow-[0_0_18px_rgba(200,176,122,0.35)] sm:size-24" />
          <p className="inline-flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.26em] text-[#d5be87] sm:text-[11px]">
            <span className="h-px w-6 bg-[#c8b07a]/50 sm:w-10" aria-hidden />
            The Pursuit of Human Potential
            <span className="h-px w-6 bg-[#c8b07a]/50 sm:w-10" aria-hidden />
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium tracking-wide text-[#f4efe4] sm:text-5xl">
            The Art of Mastery
          </h1>
          <p className="mt-2.5 font-serif text-base italic text-[#d8c18b] sm:text-xl">
            Know yourself. Master yourself. Transcend yourself.
          </p>
          <p className="mt-2 max-w-lg text-xs text-[#c7c1b3] sm:text-sm">
            ศาสตร์แห่งความเชี่ยวชาญ · {readable.length} บทเรียนครบ 13 ศาสตร์ พร้อมแบบฝึกปฏิบัติและระบบทบทวนส่วนบุคคล
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/curriculum"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-b from-[#dfd0a8] to-[#bfa46d] px-5 text-sm font-semibold text-[#0d0e0a] shadow-md transition-all hover:brightness-105 active:scale-[0.985]"
            >
              สำรวจหลักสูตร <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/training"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#c8b07a]/50 bg-[#0c0d0a]/75 px-5 text-sm font-medium text-[#ede9df] backdrop-blur-xs transition-all hover:border-[#dfd0a8] hover:bg-[#191b16]/90"
            >
              <Play className="size-3.5 text-[#d8c18b]" /> เริ่มฝึกวันนี้
            </Link>
            <Link
              href="/review"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#c8b07a]/30 bg-[#0c0d0a]/65 px-4 text-sm font-medium text-[#d8c18b] backdrop-blur-xs transition-all hover:border-[#c8b07a]/70 hover:text-[#f4efe4]"
            >
              ทบทวน {dueCount > 0 ? <Badge tone="accent">{dueCount}</Badge> : null}
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== 2. THE THREE PILLARS ==================== */}
      <section className="mt-10">
        <div className="mb-5 flex items-center justify-center gap-4">
          <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-transparent to-accent/40" aria-hidden />
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-accent">
            The Three Pillars · เสาหลักทั้งสาม
          </p>
          <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-transparent to-accent/40" aria-hidden />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {THREE_PILLARS.map((pillar) => (
            <Link
              key={pillar.kind}
              href={pillar.href}
              className="surface-card group relative flex items-start gap-4 overflow-hidden rounded-xl border border-accent/22 bg-surface/95 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/55"
            >
              <PillarEmblem kind={pillar.kind} className="mt-0.5 transition-transform duration-300 group-hover:scale-105" />
              <div className="relative z-10 min-w-0 flex-1">
                <h2 className="font-serif text-lg font-medium tracking-wide text-text group-hover:text-accent-strong">
                  {pillar.title}
                </h2>
                <p className="text-[11px] font-medium text-accent/90">{pillar.titleTh}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted">{pillar.description}</p>
              </div>
              <LaurelCorner className="absolute right-1 bottom-0.5 h-12 w-20 transition-opacity group-hover:opacity-90" />
            </Link>
          ))}
        </div>
      </section>

      {/* ==================== 3. PERSONAL DASHBOARD (REAL DATA) ==================== */}
      <section className="mt-12 border-t border-border/70 pt-10">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-1.5 inline-flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-accent">
              <span className="h-px w-4 bg-accent/60" aria-hidden />
              {formatDate(today)} · Personal Sanctuary
            </p>
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-text sm:text-3xl">แดชบอร์ด</h2>
            <p className="mt-1 text-xs text-muted sm:text-sm">ภาพรวมการฝึกของคุณจากข้อมูลที่บันทึกจริง — ไม่มีตัวเลขสมมติ</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/planner" className={buttonVariants({ variant: "outline", size: "sm" })}>
              วางแผนวันนี้
            </Link>
            <Link href="/progress" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              ดูสถิติทั้งหมด <ArrowRight />
            </Link>
          </div>
        </div>

        {activeSession ? (
          <Link
            href={`/training/session/${activeSession.id}`}
            className="surface-card group mb-6 flex items-center justify-between gap-4 rounded-xl border border-accent/45 bg-gradient-to-r from-accent/12 via-accent/6 to-transparent px-5 py-4 transition-all hover:border-accent"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 text-accent">
                <Play className="size-4 fill-accent" />
              </span>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">เซสชันที่กำลังดำเนินอยู่</p>
                <p className="mt-0.5 text-sm font-medium text-text">
                  {activeSession.title} · <span className="font-normal text-muted">{trainingTypeLabel(activeSession.trainingType)}</span>
                </p>
              </div>
            </div>
            <ArrowRight className="size-4 shrink-0 text-accent transition-transform group-hover:translate-x-0.5" />
          </Link>
        ) : null}

        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <Stat
            href="/training"
            icon={<Clock className="size-4" />}
            label="ฝึกวันนี้"
            value={formatMinutes(todayMinutes)}
            hint={`เป้าหมาย ${formatMinutes(settings.dailyTargetMinutes)} (${targetPct}%)`}
          />
          <Stat
            href="/progress"
            icon={<Flame className="size-4" />}
            label="ฝึกต่อเนื่อง"
            value={`${streak.current} วัน`}
            hint={`สูงสุด ${streak.longest} วัน`}
          />
          <Stat
            href="/review"
            icon={<Layers className="size-4" />}
            label="การ์ดถึงกำหนด"
            value={dueCount}
            hint="ทบทวนแบบเว้นระยะ"
          />
          <Stat
            href="/curriculum"
            icon={<BookCheck className="size-4" />}
            label="บทเรียนที่จบ"
            value={`${completedCount}`}
            hint={`จาก ${readable.length} บทที่เปิดอ่านได้`}
          />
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
                  <p className="rounded-xl border border-border/70 bg-elevated/30 px-4 py-3 text-sm text-muted">
                    วันนี้เป็นวันพัก — การพักเป็นส่วนหนึ่งของการฝึก
                  </p>
                ) : (
                  <>
                    <div className="mb-4 flex items-center gap-3">
                      <ProgressBar value={totals?.percent ?? 0} className="flex-1" />
                      <span className="font-mono text-xs tabular-nums text-accent">{Math.round(totals?.percent ?? 0)}%</span>
                    </div>
                    <ul className="flex flex-col divide-y divide-border/70">
                      {plan.items.map((item) => (
                        <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                          {item.completed ? (
                            <CheckCircle2 className="size-4 shrink-0 text-success" />
                          ) : (
                            <Circle className="size-4 shrink-0 text-muted/70" />
                          )}
                          <span className={item.completed ? "flex-1 text-muted line-through" : "flex-1 text-text"}>{item.title}</span>
                          <span className="rounded-md bg-elevated/70 px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted">
                            {item.plannedMinutes} นาที
                          </span>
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
                        className="group flex items-center gap-4 rounded-xl border border-border/85 bg-bg/45 px-4 py-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-accent/45 hover:bg-elevated/55"
                      >
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent transition-colors group-hover:border-accent/50 group-hover:bg-accent/15">
                          <DisciplineIcon name={d?.icon ?? "BookOpen"} className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-text group-hover:text-accent-strong">{l.titleTh}</p>
                          <p className="mt-0.5 truncate text-xs text-muted">
                            {d?.titleTh} · {l.title} · {l.estimatedMinutes} นาที
                          </p>
                          {p ? <ProgressBar value={p.progressPercent} className="mt-2.5" /> : null}
                        </div>
                        <ArrowRight className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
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
                  <ul className="flex flex-col divide-y divide-border/70">
                    {recentSessions.map((s) => (
                      <li key={s.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-text">{s.title}</p>
                          <p className="mt-0.5 text-xs text-muted">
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
              </CardBody>
            </Card>
          </div>

          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader
                title="ระดับความเชี่ยวชาญ"
                description="จากการประเมินตนเองพร้อมหลักฐาน — ไม่ใช่จากการเรียนจบ"
                action={
                  <Link href="/progress/mastery" className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label="ดูระดับความเชี่ยวชาญ">
                    <ArrowRight />
                  </Link>
                }
              />
              <CardBody className="flex flex-col gap-1.5">
                {getDisciplines().map((d) => {
                  const level = latestMastery.get(d.id)?.level ?? 0;
                  return (
                    <Link
                      key={d.id}
                      href={`/curriculum/${d.id}`}
                      className="group flex items-center gap-3 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-elevated/70"
                    >
                      <DisciplineIcon name={d.icon} className="size-3.5 shrink-0 text-muted group-hover:text-accent" />
                      <span className="w-28 truncate text-text group-hover:text-accent-strong">{d.titleTh}</span>
                      <div className="flex flex-1 gap-1" aria-label={`Level ${level}`}>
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
                      <span className="w-4 text-right font-mono tabular-nums text-muted">{level}</span>
                    </Link>
                  );
                })}
                <p className="mt-2.5 border-t border-border/60 pt-2.5 text-[11px] leading-relaxed text-muted">
                  {MASTERY_LEVELS.map((m) => `${m.level} ${m.labelTh}`).join(" · ")}
                </p>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="บันทึกล่าสุด"
                action={
                  <Link href="/journal" className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label="เปิดบันทึก">
                    <ArrowRight />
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
                        <Link href={`/journal/${j.id}`} className="block rounded-lg px-2.5 py-2 transition-colors hover:bg-elevated/75">
                          <p className="truncate text-sm font-medium text-text">{j.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted">{formatDate(j.entryDate)}</p>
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

            <Card>
              <CardHeader
                title="หมุดหมาย · Milestones"
                action={
                  <Link href="/progress" className={buttonVariants({ variant: "ghost", size: "sm" })} aria-label="ดูหมุดหมาย">
                    <ArrowRight />
                  </Link>
                }
              />
              <CardBody>
                {milestones.length === 0 ? (
                  <p className="text-xs text-muted">หมุดหมายจะถูกบันทึกอัตโนมัติจากกิจกรรมจริงของคุณ</p>
                ) : (
                  <ul className="flex flex-col gap-2.5 text-sm">
                    {milestones.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg bg-elevated/45 px-3 py-2">
                        <span className="flex items-center gap-2 text-text">
                          <Sparkles className="size-3.5 shrink-0 text-accent" />
                          {m.title}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted">{formatDateTime(m.achievedAt, settings.timezone)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </section>

      {/* ==================== 4. THE CURRICULUM SHOWCASE ==================== */}
      <section className="mt-14 border-t border-border/70 pt-12">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">The Curriculum</p>
            <h2 className="mt-2.5 font-serif text-2xl font-medium leading-snug text-text sm:text-3xl">
              A Timeless Curriculum for a Higher Life
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              ผสานแก่นคิดทางปรัชญา จิตวิทยา และวิทยาศาสตร์การเรียนรู้เข้ากับแบบฝึกปฏิบัติจริงทั้ง 13 ศาสตร์ เพื่อการคิดที่คมชัด วินัยที่มั่นคง และชีวิตที่มีความหมาย
            </p>
            <Link
              href="/curriculum"
              className="mt-5 inline-flex items-center gap-2 border-b border-accent/50 pb-1 text-sm font-medium text-accent transition-colors hover:border-accent hover:text-accent-strong"
            >
              สำรวจหลักสูตรทั้งหมด 13 ศาสตร์ <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-3">
            {SHOWCASE_CARDS.map((card) => {
              const stats = disciplineStats(card.disciplineId);
              return (
                <Link
                  key={card.disciplineId}
                  href={`/curriculum/${card.disciplineId}`}
                  className="surface-card group relative flex min-h-36 flex-col justify-end overflow-hidden rounded-xl border border-accent/25 bg-[#121410] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/65"
                >
                  {card.image ? (
                    <img
                      src={card.image}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 size-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    /* Serene concentric Zen sand garden SVG background */
                    <svg
                      viewBox="0 0 320 180"
                      fill="none"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 size-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                    >
                      <rect width="320" height="180" fill="#171913" />
                      {[26, 40, 54, 68, 82, 98, 116, 136, 158].map((r) => (
                        <ellipse
                          key={r}
                          cx="228"
                          cy="82"
                          rx={r * 1.45}
                          ry={r * 0.62}
                          stroke="#c8b07a"
                          strokeOpacity="0.16"
                          strokeWidth="1.2"
                        />
                      ))}
                      <ellipse cx="228" cy="82" rx="28" ry="18" fill="#0d0e0a" stroke="#c8b07a" strokeOpacity="0.32" />
                    </svg>
                  )}
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(12,13,10,0.12) 0%, rgba(12,13,10,0.58) 55%, rgba(12,13,10,0.94) 100%)",
                    }}
                  />
                  <div className="relative z-10">
                    <span className="mb-1 inline-block font-mono text-[10px] text-[#d8c18b]/85">{stats.total} บทเรียน</span>
                    <h3 className="font-serif text-base font-medium leading-tight text-[#f4efe4] group-hover:text-[#dfd0a8]">
                      {card.titleTh}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-[#cfc9ba]/85">{card.title}</p>
                    <p className="mt-1.5 text-[9.5px] font-medium tracking-[0.14em] text-[#c8b07a]/80">{card.tags}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== 5. THE KNOWLEDGE MAP & PATHWAYS ==================== */}
      <section className="mt-14 border-t border-border/70 pt-12">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">The Knowledge Map</p>
            <h2 className="mt-2.5 font-serif text-2xl font-medium leading-snug text-text sm:text-3xl">
              A Connected Map of Wisdom and Practice
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              สำรวจความเชื่อมโยงของแนวคิด หลักการ และแบบฝึกข้ามศาสตร์ มองเห็นโครงสร้างความรู้ทั้งระบบและเดินตามเส้นทางที่ออกแบบไว้
            </p>
            <Link
              href="/map"
              className="mt-5 inline-flex items-center gap-2 border-b border-accent/50 pb-1 text-sm font-medium text-accent transition-colors hover:border-accent hover:text-accent-strong"
            >
              เปิดแผนที่ความรู้ <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="lg:col-span-4">
            <KnowledgeMapDiagram />
          </div>

          <div className="lg:col-span-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
              Curated Pathways · เส้นทางแนะนำ
            </p>
            <div className="divide-y divide-border/80 rounded-xl border border-border/80 bg-surface/85 px-4">
              {pathways.map((path, idx) => (
                <Link
                  key={path.id}
                  href={`/paths/${path.id}`}
                  className="group flex items-center gap-3.5 py-4 transition-colors"
                >
                  <PathwayIcon index={idx} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-sm font-medium text-text group-hover:text-accent-strong">
                      {path.titleTh}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">{path.title}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              ))}
              <Link href="/paths" className="group flex items-center gap-3.5 py-4 transition-colors">
                <PathwayIcon index={2} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-sm font-medium text-text group-hover:text-accent-strong">
                    เส้นทางการเรียนทั้งหมด
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">All Learning Paths & Guided Journeys</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 6. CONTEMPLATIVE QUOTE BANNER ==================== */}
      <section className="surface-card relative mt-14 overflow-hidden rounded-2xl border border-accent/25">
        <img
          src="/images/quote-mountains.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(226,220,206,0.22) 0%, rgba(235,230,218,0.52) 50%, rgba(212,206,192,0.4) 100%)",
          }}
        />
        <div className="relative z-10 flex flex-col items-center px-6 py-14 text-center sm:py-16">
          <blockquote className="max-w-2xl font-serif text-xl font-medium italic leading-relaxed text-[#1a1c17] sm:text-3xl">
            “The unexamined life is not worth living.”
          </blockquote>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.26em] text-[#3a3c34]">— Socrates —</p>
          <p className="mt-2 text-xs font-medium text-[#2c2e28]/90 sm:text-sm">
            ชีวิตที่ปราศจากการใคร่ครวญ ย่อมไม่คู่ควรแก่การดำรงอยู่
          </p>
        </div>
      </section>

      {/* ==================== 7. EDITORIAL FOOTER ==================== */}
      <footer className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-6 text-xs text-muted sm:flex-row">
        <div className="flex items-center gap-3">
          <MasteryEmblem className="size-6 shrink-0" />
          <span className="font-serif text-sm font-medium text-text">The Art of Mastery</span>
          <span className="hidden text-border sm:inline">|</span>
          <span className="hidden italic text-muted md:inline">Philosophy for a more conscious, capable, and meaningful life.</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/curriculum" className="hover:text-accent">Curriculum</Link>
          <Link href="/map" className="hover:text-accent">Knowledge Map</Link>
          <Link href="/training" className="hover:text-accent">Training</Link>
          <Link href="/library" className="hover:text-accent">Library</Link>
          <Link href="/references" className="hover:text-accent">References</Link>
        </div>
      </footer>
    </div>
  );
}
