import Link from "next/link";
import { and, desc, eq, gte, isNotNull, sql } from "drizzle-orm";
import { getDisciplines, publishedLessons } from "@/lib/content/registry";
import { TRAINING_TYPES, masteryLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getLatestMastery, getProgressMap, getStreak, getTrainingMinutesByDay } from "@/lib/server/data";
import { evaluateMilestones } from "@/lib/server/milestones";
import { getContext } from "@/lib/server/user-settings";
import { createMilestone, deleteMilestone } from "@/lib/actions/milestones";
import { addDays, dateRange, formatDateTime, formatMinutes } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { PageHeader, SectionTitle, Stat } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { BarSeries, LineSeries } from "@/components/charts/charts";

export const metadata = { title: "Progress" };

const short = (ymd: string) => `${Number(ymd.slice(8))}/${Number(ymd.slice(5, 7))}`;

export default async function ProgressPage() {
  const { user, settings, today } = await getContext();
  const db = getDb();
  const from = addDays(today, -29);
  const days = dateRange(from, today);

  const [minutes, progress, streak, reviewRows, ratingRows, typeRows, selfRatings, submissionScores, latestMastery, milestones, totals] = await Promise.all([
    getTrainingMinutesByDay(user.id, from, today),
    getProgressMap(user.id),
    getStreak(user.id, today),
    db
      .select({ d: schema.reviewHistory.localDate, n: sql<number>`count(*)` })
      .from(schema.reviewHistory)
      .where(and(eq(schema.reviewHistory.userId, user.id), gte(schema.reviewHistory.localDate, from)))
      .groupBy(schema.reviewHistory.localDate),
    db
      .select({ rating: schema.reviewHistory.rating, n: sql<number>`count(*)` })
      .from(schema.reviewHistory)
      .where(and(eq(schema.reviewHistory.userId, user.id), gte(schema.reviewHistory.localDate, from)))
      .groupBy(schema.reviewHistory.rating),
    db
      .select({ t: schema.trainingSessions.trainingType, s: sql<number>`sum(${schema.trainingSessions.durationSeconds})` })
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "completed")))
      .groupBy(schema.trainingSessions.trainingType),
    db
      .select({ d: schema.trainingSessions.localDate, avg: sql<number>`avg(${schema.trainingSessions.selfRating})` })
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, user.id), isNotNull(schema.trainingSessions.selfRating), gte(schema.trainingSessions.localDate, from)))
      .groupBy(schema.trainingSessions.localDate),
    db
      .select({ avg: sql<number>`avg(${schema.exerciseSubmissions.selfScore})`, n: sql<number>`count(${schema.exerciseSubmissions.selfScore})` })
      .from(schema.exerciseSubmissions)
      .where(eq(schema.exerciseSubmissions.userId, user.id)),
    getLatestMastery(user.id),
    db.select().from(schema.milestones).where(eq(schema.milestones.userId, user.id)).orderBy(desc(schema.milestones.achievedAt)),
    db
      .select({ n: sql<number>`count(*)`, s: sql<number>`coalesce(sum(${schema.trainingSessions.durationSeconds}),0)` })
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, user.id), eq(schema.trainingSessions.status, "completed"))),
  ]);
  await evaluateMilestones(user.id, streak.longest);

  const reviewsByDay = new Map(reviewRows.map((r) => [r.d, Number(r.n)]));
  const ratingCount = Object.fromEntries(ratingRows.map((r) => [r.rating, Number(r.n)]));
  const totalReviews = Object.values(ratingCount).reduce((s, n) => s + n, 0);
  const recalled = (ratingCount.hard ?? 0) + (ratingCount.good ?? 0) + (ratingCount.easy ?? 0);
  const retention = totalReviews ? Math.round((recalled / totalReviews) * 100) : null;
  const minutes30 = [...minutes.values()].reduce((s, m) => s + m, 0);
  const activeDays30 = days.filter((d) => (minutes.get(d) ?? 0) > 0 || (reviewsByDay.get(d) ?? 0) > 0).length;
  const completedIds = new Set([...progress.values()].filter((p) => p.status === "completed").map((p) => p.lessonId));
  const published = publishedLessons();
  const selfRatingByDay = new Map(selfRatings.map((r) => [r.d, Math.round(Number(r.avg) * 10) / 10]));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Progress Analytics"
        title="ความก้าวหน้า"
        description="แยกข้อมูลเชิงวัตถุ (สิ่งที่บันทึกได้: เวลา จำนวน ผลการทบทวน) ออกจากข้อมูลเชิงอัตวิสัย (การประเมินตนเอง) อย่างชัดเจน"
        actions={
          <Link href="/progress/mastery" className={buttonVariants({ variant: "primary" })}>
            Mastery Tracker
          </Link>
        }
      />

      <SectionTitle>เชิงวัตถุ · Objective metrics</SectionTitle>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="เวลาฝึก 30 วัน" value={formatMinutes(minutes30)} hint={`รวมทั้งหมด ${formatMinutes(Number(totals[0]?.s ?? 0) / 60)}`} />
        <Stat label="วันที่ฝึก (30 วัน)" value={`${activeDays30} วัน`} hint={`ต่อเนื่อง ${streak.current} · สูงสุด ${streak.longest}`} />
        <Stat label="บทเรียนที่จบ" value={`${completedIds.size}/${published.length}`} hint="จากบทที่พร้อมเรียน" />
        <Stat
          label="อัตราจำได้ (30 วัน)"
          value={retention === null ? "—" : `${retention}%`}
          hint={totalReviews ? `${totalReviews} ครั้ง · ลืม ${ratingCount.again ?? 0}` : "ยังไม่มีการทบทวน"}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="เวลาฝึกรายวัน (นาที)" description="30 วันล่าสุด · จากเซสชันที่บันทึกจบ" />
          <CardBody>
            <BarSeries unit="นาที" caption="เวลาฝึกรายวัน 30 วันล่าสุด" data={days.map((d) => ({ label: short(d), value: minutes.get(d) ?? 0 }))} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="การทบทวนรายวัน (ครั้ง)" description="30 วันล่าสุด" />
          <CardBody>
            <BarSeries unit="ครั้ง" caption="จำนวนการทบทวนรายวัน 30 วันล่าสุด" data={days.map((d) => ({ label: short(d), value: reviewsByDay.get(d) ?? 0 }))} />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="เวลาฝึกตามประเภท (นาที)" description="ทั้งหมดที่บันทึก" />
          <CardBody>
            <BarSeries
              horizontal
              height={300}
              unit="นาที"
              caption="เวลาฝึกตามประเภทการฝึก"
              data={TRAINING_TYPES.map((t) => ({ label: t.labelTh, value: Math.round(Number(typeRows.find((r) => r.t === t.key)?.s ?? 0) / 60) }))}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="บทเรียนที่จบตามศาสตร์" description="จำนวนบท (ความคืบหน้า ไม่ใช่ความเชี่ยวชาญ)" />
          <CardBody>
            <BarSeries
              horizontal
              height={360}
              unit="บท"
              caption="จำนวนบทเรียนที่จบในแต่ละศาสตร์"
              data={getDisciplines().map((d) => ({ label: d.titleTh, value: [...completedIds].filter((id) => id.startsWith(`${d.id}.`)).length }))}
            />
          </CardBody>
        </Card>
      </div>

      <div className="mt-10">
        <SectionTitle>เชิงอัตวิสัย · Subjective self-assessment</SectionTitle>
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="คะแนนประเมินตนเองของเซสชัน (เฉลี่ยรายวัน, 1–5)" description="ความรู้สึกของคุณต่อคุณภาพการฝึก — ไม่ใช่การวัดผลภายนอก" />
            <CardBody>
              {selfRatings.length === 0 ? (
                <p className="text-xs text-muted">ยังไม่มีการประเมินตนเองใน 30 วัน</p>
              ) : (
                <LineSeries unit="/ 5" domain={[0, 5]} caption="คะแนนประเมินตนเองเฉลี่ยรายวัน" data={days.map((d) => ({ label: short(d), value: selfRatingByDay.get(d) ?? null }))} />
              )}
              <p className="mt-3 text-xs text-muted">
                คะแนนตนเองของงานแบบฝึก: {submissionScores[0]?.n ? `เฉลี่ย ${Number(submissionScores[0].avg).toFixed(1)}/5 จาก ${submissionScores[0].n} งาน` : "ยังไม่มี"}
              </p>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="ระดับความเชี่ยวชาญที่ประเมิน" description="ล่าสุดของแต่ละศาสตร์ (ภาพรวม)" />
            <CardBody className="flex flex-col gap-1.5">
              {getDisciplines().map((d) => {
                const a = latestMastery.get(d.id);
                return (
                  <div key={d.id} className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-text">{d.titleTh}</span>
                    <span className="text-muted">{a ? masteryLabel(a.level) : "ยังไม่ประเมิน (0)"}</span>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        </div>
      </div>

      <Card className="mt-10">
        <CardHeader title={`หมุดหมาย · Milestones (${milestones.length})`} description="อัตโนมัติจากกิจกรรมจริง หรือบันทึกเองสำหรับความสำเร็จนอกแอป" />
        <CardBody className="flex flex-col gap-4">
          <ul className="flex flex-col divide-y divide-border">
            {milestones.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm text-text">
                    {m.title} <Badge tone={m.milestoneType === "automatic" ? "accent" : "neutral"}>{m.milestoneType === "automatic" ? "อัตโนมัติ" : "บันทึกเอง"}</Badge>
                  </p>
                  <p className="text-[11px] text-muted">
                    {m.description ? `${m.description} · ` : ""}
                    {formatDateTime(m.achievedAt, settings.timezone)}
                  </p>
                </div>
                {m.milestoneType === "manual" ? (
                  <form action={deleteMilestone}>
                    <input type="hidden" name="id" value={m.id} />
                    <ConfirmSubmit message="ลบหมุดหมายนี้?">ลบ</ConfirmSubmit>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
          <form action={createMilestone} className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-4">
            <Field label="ชื่อหมุดหมาย" htmlFor="ms-title" className="sm:col-span-2">
              <Input id="ms-title" name="title" required maxLength={200} />
            </Field>
            <Field label="วันที่" htmlFor="ms-date">
              <Input id="ms-date" name="achievedOn" type="date" required defaultValue={today} />
            </Field>
            <Field label="รายละเอียด" htmlFor="ms-desc">
              <Input id="ms-desc" name="description" maxLength={2000} />
            </Field>
            <div className="sm:col-span-4">
              <SubmitButton size="sm" variant="secondary">เพิ่มหมุดหมาย</SubmitButton>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
