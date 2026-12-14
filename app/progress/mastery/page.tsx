import Link from "next/link";
import { and, desc, eq, sql } from "drizzle-orm";
import { disciplineStats, getDiscipline, getDisciplines, registry } from "@/lib/content/registry";
import { MASTERY_LEVELS, masteryLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getLatestMastery } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { addEvidence, createAssessment, deleteAssessment, deleteEvidence } from "@/lib/actions/mastery";
import { formatDateTime, formatMinutes } from "@/lib/utils/dates";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, PageHeader, Stat } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { DisciplineIcon } from "@/components/discipline-icon";

export const metadata = { title: "Mastery Tracker" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

const LEVEL_CRITERIA = [
  "ยังไม่ได้เริ่มฝึกทักษะนี้",
  "เข้าใจแนวคิดพื้นฐาน อธิบายได้ แต่ยังไม่ได้ลงมือฝึกจริงอย่างสม่ำเสมอ",
  "ฝึกตามแบบฝึกได้ภายใต้โครงสร้าง ยังต้องพึ่งตัวอย่างหรือคำแนะนำ",
  "ใช้ได้จริงในสถานการณ์ทั่วไปอย่างสม่ำเสมอ มีผลงาน/หลักฐานรองรับ",
  "ใช้ได้ในสถานการณ์ซับซ้อนหรือไม่คุ้นเคย ปรับวิธีได้เอง สอนผู้อื่นได้",
  "ผลงานระดับสูงต่อเนื่อง สร้างวิธีหรือกรอบคิดของตนเอง บูรณาการข้ามศาสตร์",
];

export default async function MasteryPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const { user, settings } = await getContext();
  const latest = await getLatestMastery(user.id);
  const selected = getDiscipline(one(sp.discipline));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/progress" className="hover:text-text">ความก้าวหน้า</Link> / Mastery
      </nav>
      <PageHeader
        eyebrow="Mastery Tracker"
        title="ระดับความเชี่ยวชาญ 0–5"
        description="ระดับนี้แยกจากความคืบหน้าการเรียน — เปลี่ยนได้เฉพาะเมื่อคุณประเมินตนเองพร้อมหลักฐานการปฏิบัติจริง การเรียนจบบทเรียนไม่เพิ่มระดับโดยอัตโนมัติ"
      />
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card className="h-fit p-2">
          {getDisciplines().map((d) => {
            const level = latest.get(d.id)?.level ?? 0;
            return (
              <Link
                key={d.id}
                href={`/progress/mastery?discipline=${d.id}`}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${selected?.id === d.id ? "bg-elevated text-text" : "text-muted hover:bg-elevated/60 hover:text-text"}`}
              >
                <DisciplineIcon name={d.icon} className="size-4 shrink-0" />
                <span className="flex-1 truncate">{d.titleTh}</span>
                <span className="font-mono text-xs">{level}</span>
              </Link>
            );
          })}
        </Card>

        {selected ? (
          <DisciplineMastery userId={user.id} disciplineId={selected.id} timezone={settings.timezone} />
        ) : (
          <Card>
            <CardHeader title="เกณฑ์ระดับความเชี่ยวชาญ" description="เลือกศาสตร์ทางซ้ายเพื่อประเมินและบันทึกหลักฐาน" />
            <CardBody className="flex flex-col gap-3">
              {MASTERY_LEVELS.map((m) => (
                <div key={m.level} className="flex gap-4 rounded-lg border border-border p-3">
                  <span className="font-serif text-2xl text-accent">{m.level}</span>
                  <div>
                    <p className="text-sm text-text">
                      {m.labelTh} · {m.label}
                    </p>
                    <p className="text-xs text-muted">{LEVEL_CRITERIA[m.level]}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>
        )}
      </div>
    </div>
  );
}

async function DisciplineMastery({ userId, disciplineId, timezone }: { userId: string; disciplineId: string; timezone: string }) {
  const d = getDiscipline(disciplineId)!;
  const db = getDb();
  const [assessments, evidence, completed, sessions, submissions] = await Promise.all([
    db
      .select()
      .from(schema.masteryAssessments)
      .where(and(eq(schema.masteryAssessments.userId, userId), eq(schema.masteryAssessments.disciplineId, disciplineId)))
      .orderBy(desc(schema.masteryAssessments.assessedAt)),
    db
      .select()
      .from(schema.masteryEvidence)
      .where(and(eq(schema.masteryEvidence.userId, userId), eq(schema.masteryEvidence.disciplineId, disciplineId)))
      .orderBy(desc(schema.masteryEvidence.createdAt)),
    db
      .select({ n: sql<number>`count(*)` })
      .from(schema.lessonProgress)
      .where(and(eq(schema.lessonProgress.userId, userId), eq(schema.lessonProgress.disciplineId, disciplineId), eq(schema.lessonProgress.status, "completed"))),
    db
      .select({ n: sql<number>`count(*)`, s: sql<number>`coalesce(sum(${schema.trainingSessions.durationSeconds}),0)` })
      .from(schema.trainingSessions)
      .where(and(eq(schema.trainingSessions.userId, userId), eq(schema.trainingSessions.disciplineId, disciplineId), eq(schema.trainingSessions.status, "completed"))),
    db
      .select({ n: sql<number>`count(*)` })
      .from(schema.exerciseSubmissions)
      .where(and(eq(schema.exerciseSubmissions.userId, userId), eq(schema.exerciseSubmissions.disciplineId, disciplineId), eq(schema.exerciseSubmissions.status, "submitted"))),
  ]);
  const topics = d.moduleIds.flatMap((m) =>
    registry.modules[m]!.items.filter((i) => i.kind === "topic").map((i) => registry.topics[i.topicId]!),
  );
  const skillName = (key: string) => (key === disciplineId ? `${d.titleTh} (ภาพรวม)` : (registry.topics[key]?.titleTh ?? key));
  const latestOverall = assessments.find((a) => a.skillKey === disciplineId);
  const stats = disciplineStats(disciplineId);

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader
          title={`${d.titleTh} · ${d.title}`}
          description={latestOverall ? `ล่าสุด: ${masteryLabel(latestOverall.level)} · ${formatDateTime(latestOverall.assessedAt, timezone)}` : "ยังไม่เคยประเมิน — ระดับ 0"}
        />
        <CardBody>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">ข้อมูลเชิงวัตถุ (Objective) — ใช้ประกอบการประเมิน</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="บทเรียนที่จบ" value={`${completed[0]?.n ?? 0}/${stats.published}`} />
            <Stat label="เซสชันฝึก" value={Number(sessions[0]?.n ?? 0)} />
            <Stat label="เวลาฝึก" value={formatMinutes(Number(sessions[0]?.s ?? 0) / 60)} />
            <Stat label="งานที่ส่ง" value={Number(submissions[0]?.n ?? 0)} />
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="บันทึกการประเมินใหม่" description="ประเมินอย่างซื่อตรง ระดับ 3 ขึ้นไปต้องมีหลักฐานการปฏิบัติจริงหรือการนำไปใช้" />
        <CardBody>
          <form action={createAssessment} className="flex flex-col gap-4">
            <input type="hidden" name="disciplineId" value={disciplineId} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="ทักษะ" htmlFor="skillKey">
                <Select id="skillKey" name="skillKey" defaultValue={disciplineId}>
                  <option value={disciplineId}>{d.titleTh} (ภาพรวม)</option>
                  {topics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titleTh}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ระดับ" htmlFor="level">
                <Select id="level" name="level" defaultValue={String(latestOverall?.level ?? 0)}>
                  {MASTERY_LEVELS.map((m) => (
                    <option key={m.level} value={m.level}>
                      {m.level} · {m.labelTh} — {LEVEL_CRITERIA[m.level]!.slice(0, 40)}…
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="การประเมินตนเอง" htmlFor="selfAssessment">
              <Textarea id="selfAssessment" name="selfAssessment" rows={3} />
            </Field>
            <Field label="ผลการปฏิบัติจริง (Practical performance)" htmlFor="practicalPerformance" hint="ทำอะไรได้ วัดผลได้อย่างไร อ้างอิงงาน/เซสชันที่เกี่ยวข้อง">
              <Textarea id="practicalPerformance" name="practicalPerformance" rows={3} />
            </Field>
            <Field label="การนำไปใช้ในชีวิตจริง" htmlFor="realWorldApplications">
              <Textarea id="realWorldApplications" name="realWorldApplications" rows={3} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="จุดอ่อน" htmlFor="weaknesses">
                <Textarea id="weaknesses" name="weaknesses" rows={3} />
              </Field>
              <Field label="แผนพัฒนา" htmlFor="improvementPlan">
                <Textarea id="improvementPlan" name="improvementPlan" rows={3} />
              </Field>
            </div>
            <div>
              <SubmitButton>บันทึกการประเมิน</SubmitButton>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={`หลักฐาน (${evidence.length})`} description="งาน ผลลัพธ์ หรือเหตุการณ์จริงที่แสดงความสามารถ" />
        <CardBody className="flex flex-col gap-3">
          {evidence.map((e) => (
            <div key={e.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
              <div className="min-w-0">
                <p className="text-sm text-text">
                  {e.title} <Badge>{e.evidenceType}</Badge>
                </p>
                <p className="text-[11px] text-muted">
                  {skillName(e.skillKey)} · {formatDateTime(e.createdAt, timezone)}
                </p>
                {e.description ? <p className="mt-1 whitespace-pre-wrap text-xs text-muted">{e.description}</p> : null}
              </div>
              <form action={deleteEvidence}>
                <input type="hidden" name="id" value={e.id} />
                <ConfirmSubmit message="ลบหลักฐานนี้?">ลบ</ConfirmSubmit>
              </form>
            </div>
          ))}
          <form action={addEvidence} className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-2">
            <input type="hidden" name="disciplineId" value={disciplineId} />
            <Select name="skillKey" defaultValue={disciplineId} aria-label="ทักษะ">
              <option value={disciplineId}>{d.titleTh} (ภาพรวม)</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>{t.titleTh}</option>
              ))}
            </Select>
            <Select name="evidenceType" defaultValue="text" aria-label="ประเภทหลักฐาน">
              <option value="text">บันทึกข้อความ</option>
              <option value="submission">งานแบบฝึก</option>
              <option value="portfolio">ผลงาน Portfolio</option>
              <option value="journal">บันทึก Journal</option>
              <option value="session">เซสชันฝึก</option>
            </Select>
            <Input name="title" required maxLength={200} placeholder="ชื่อหลักฐาน" className="sm:col-span-2" aria-label="ชื่อหลักฐาน" />
            <Textarea name="description" rows={2} placeholder="รายละเอียด / ลิงก์ / ผลลัพธ์ที่วัดได้" className="sm:col-span-2" aria-label="รายละเอียด" />
            <div className="sm:col-span-2">
              <SubmitButton size="sm" variant="secondary">เพิ่มหลักฐาน</SubmitButton>
            </div>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title={`ประวัติการประเมิน (${assessments.length})`} />
        <CardBody className="flex flex-col gap-2">
          {assessments.length === 0 ? <Notice>ยังไม่มีการประเมิน — ระดับเริ่มต้นคือ 0</Notice> : null}
          {assessments.map((a) => (
            <details key={a.id} className="rounded-lg border border-border px-4 py-3">
              <summary className="cursor-pointer text-sm text-text">
                {skillName(a.skillKey)} — {masteryLabel(a.level)}{" "}
                <span className="text-xs text-muted">· {formatDateTime(a.assessedAt, timezone)}</span>
              </summary>
              <dl className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
                {(
                  [
                    ["การประเมินตนเอง", a.selfAssessment],
                    ["ผลการปฏิบัติจริง", a.practicalPerformance],
                    ["การนำไปใช้", a.realWorldApplications],
                    ["จุดอ่อน", a.weaknesses],
                    ["แผนพัฒนา", a.improvementPlan],
                  ] as const
                )
                  .filter(([, v]) => v)
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted">{k}</dt>
                      <dd className="mt-0.5 whitespace-pre-wrap text-text">{v}</dd>
                    </div>
                  ))}
              </dl>
              <form action={deleteAssessment} className="mt-3 flex justify-end">
                <input type="hidden" name="id" value={a.id} />
                <ConfirmSubmit message="ลบการประเมินนี้?">ลบ</ConfirmSubmit>
              </form>
            </details>
          ))}
        </CardBody>
      </Card>
    </div>
  );
}
