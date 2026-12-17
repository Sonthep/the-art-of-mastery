import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, like } from "drizzle-orm";
import { ArrowLeft, ArrowRight, BookOpen, ChevronRight, Clock, Dumbbell } from "lucide-react";
import {
  adjacentLessons,
  crossDisciplinaryLinks,
  getConcept,
  getDiscipline,
  getLesson,
  getReference,
  isReadable,
  registry,
} from "@/lib/content/registry";
import { getLessonBody } from "@/lib/server/lesson-body";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { EPISTEMIC_TYPES, LEVELS, trainingTypeLabel } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { getContext } from "@/lib/server/user-settings";
import { createNote, deleteNote } from "@/lib/actions/lessons";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { Badge, StatusBadge, VerificationBadge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { EmptyState, Notice, Prose } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";
import { LessonReader } from "@/components/lesson/lesson-reader";
import { AddRecallButton, CompleteButton } from "@/components/lesson/lesson-actions";

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  return { title: lesson ? lesson.titleTh : "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId);
  if (!lesson) notFound();
  const discipline = getDiscipline(lesson.disciplineId)!;
  const mod = registry.modules[lesson.moduleId];
  const topic = registry.topics[lesson.topicId];
  const { user, settings } = await getContext();
  const body = isReadable(lesson) ? await getLessonBody(lesson.id) : null;

  const db = getDb();
  const [progress, bookmark, highlights, notes, cards] = await Promise.all([
    db.query.lessonProgress.findFirst({
      where: and(eq(schema.lessonProgress.userId, user.id), eq(schema.lessonProgress.lessonId, lesson.id)),
    }),
    db.query.bookmarks.findFirst({
      where: and(
        eq(schema.bookmarks.userId, user.id),
        eq(schema.bookmarks.targetType, "lesson"),
        eq(schema.bookmarks.targetId, lesson.id),
      ),
    }),
    db
      .select({ id: schema.highlights.id, text: schema.highlights.text, note: schema.highlights.note })
      .from(schema.highlights)
      .where(and(eq(schema.highlights.userId, user.id), eq(schema.highlights.lessonId, lesson.id))),
    db
      .select()
      .from(schema.notes)
      .where(and(eq(schema.notes.userId, user.id), eq(schema.notes.lessonId, lesson.id)))
      .orderBy(desc(schema.notes.updatedAt)),
    db
      .select({ id: schema.reviewCards.id })
      .from(schema.reviewCards)
      .where(and(eq(schema.reviewCards.userId, user.id), like(schema.reviewCards.sourceKey, `${lesson.id}#%`))),
  ]);

  const { prev, next } = adjacentLessons(lesson.id);
  const level = LEVELS.find((l) => l.value === lesson.level);
  const prerequisites = lesson.prerequisites.map((id) => registry.lessons[id]).filter(Boolean);
  const related = crossDisciplinaryLinks(lesson);
  const concepts = lesson.relatedConcepts.map((id) => getConcept(id)).filter(Boolean);
  const references = lesson.references.map((id) => getReference(id)).filter(Boolean);
  const completed = progress?.status === "completed";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link href="/curriculum" className="hover:text-text">หลักสูตร</Link>
        <ChevronRight className="size-3.5 text-muted/60" />
        <Link href={`/curriculum/${discipline.id}`} className="hover:text-text">{discipline.titleTh}</Link>
        <ChevronRight className="size-3.5 text-muted/60" />
        <Link href={`/curriculum/${discipline.id}#${lesson.moduleId}`} className="hover:text-text">{mod?.titleTh}</Link>
        <ChevronRight className="size-3.5 text-muted/60" />
        <Link href={`/curriculum/${discipline.id}#${lesson.topicId}`} className="text-text/90 hover:text-accent">{topic?.titleTh}</Link>
      </nav>

      <header className="surface-card mx-auto mb-8 max-w-[48rem] rounded-2xl border border-border/85 bg-surface/90 p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone="accent">{level ? `${level.labelTh} · ${level.label}` : `Level ${lesson.level}`}</Badge>
          <StatusBadge status={lesson.publicationStatus} />
          {completed ? <Badge tone="success">เรียนจบแล้ว</Badge> : null}
          <span className="ml-auto inline-flex items-center gap-3 text-xs text-muted">
            {body ? (
              <span className="inline-flex items-center gap-1">
                <BookOpen className="size-3.5 text-accent/80" /> อ่าน ~{body.readingMinutes} นาที
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5 text-accent/80" /> ฝึก ~{lesson.estimatedMinutes} นาที
            </span>
          </span>
        </div>
        <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-text sm:text-4xl">{lesson.titleTh}</h1>
        <p className="mt-1.5 text-sm font-medium text-muted">{lesson.title}</p>
        <p className="mt-4 text-[15px] leading-relaxed text-text/85">
          {lesson.publicationStatus === "draft"
            ? "ฉบับร่างสำหรับฝึกปฏิบัติ เนื้อหาและแหล่งอ้างอิงยังอยู่ระหว่างตรวจสอบ"
            : lesson.description}
        </p>
        {lesson.epistemicTypes.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border/60 pt-4">
            {lesson.epistemicTypes.map((k) => (
              <Badge key={k} tone="neutral">
                {EPISTEMIC_TYPES.find((e) => e.key === k)?.labelTh ?? k}
              </Badge>
            ))}
          </div>
        ) : null}
        <p className="mt-3 text-[11px] text-muted">
          เวอร์ชันเนื้อหา {lesson.contentVersion}
          {lesson.lastUpdated ? ` · ปรับปรุง ${formatDate(lesson.lastUpdated)}` : ""}
        </p>
        {prerequisites.length > 0 ? (
          <div className="mt-4 rounded-xl border border-accent/25 bg-accent/5 px-4 py-3 text-xs">
            <span className="font-medium text-accent">ควรเรียนก่อน: </span>
            {prerequisites.map((p, i) => (
              <span key={p!.id}>
                {i > 0 ? " · " : ""}
                <Link href={`/lessons/${p!.id}`} className="text-text underline decoration-accent/50 underline-offset-4 hover:text-accent">
                  {p!.titleTh}
                </Link>
              </span>
            ))}
          </div>
        ) : null}
      </header>

      {body ? (
        <LessonReader
          lessonId={lesson.id}
          html={body.html}
          toc={body.toc}
          initialFontSize={settings.readingFontSize}
          initialWidth={settings.readingWidth}
          initialBookmarked={Boolean(bookmark)}
          initialHighlights={highlights}
        />
      ) : (
        <div className="mx-auto max-w-[46rem]">
          <EmptyState
            title="บทเรียนนี้อยู่ในแผนการพัฒนาเนื้อหา"
            description="โครงสร้างและตำแหน่งในหลักสูตรถูกกำหนดแล้ว เนื้อหาเต็มจะถูกเขียนและตรวจทานตาม CONTENT_BACKLOG.md"
          />
        </div>
      )}

      <div className="mx-auto mt-14 flex max-w-[48rem] flex-col gap-6">
        {lesson.exercises.length > 0 ? (
          <Card>
            <CardHeader title="แบบฝึก · Exercises" description="ฝึกใน Training Ground — ร่าง แก้ไข และประเมินตนเองตามเกณฑ์" />
            <CardBody className="flex flex-col gap-3">
              {lesson.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="rounded-xl border border-border/85 bg-bg/45 p-4 transition-colors hover:border-accent/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text">{ex.title}</p>
                    <Badge tone="neutral">
                      {trainingTypeLabel(ex.type)} · {ex.estimatedMinutes} นาที
                    </Badge>
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">{ex.prompt}</p>
                  <Link
                    href={`/training/exercise/${encodeURIComponent(ex.id)}`}
                    className={buttonVariants({ variant: "secondary", size: "sm", className: "mt-3.5" })}
                  >
                    <Dumbbell /> ฝึกแบบฝึกนี้
                  </Link>
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}

        {lesson.recall.length > 0 ? (
          <Card>
            <CardHeader title="คำถามทบทวน · Active Recall" description="ตอบในใจก่อนเปิดดูคำตอบ แล้วเพิ่มเข้าระบบทบทวนแบบเว้นระยะ" />
            <CardBody className="flex flex-col gap-2.5">
              {lesson.recall.map((r, i) => (
                <details
                  key={i}
                  className="group rounded-xl border border-border/85 bg-bg/40 px-4 py-3 transition-colors open:border-accent/40 open:bg-accent/5"
                >
                  <summary className="cursor-pointer text-sm font-medium text-text marker:text-accent">{r.q}</summary>
                  <p className="mt-2.5 border-t border-border/70 pt-2.5 text-xs leading-relaxed text-text/85">{r.a}</p>
                </details>
              ))}
              <div className="mt-2">
                <AddRecallButton lessonId={lesson.id} existing={cards.length} total={lesson.recall.length} />
              </div>
            </CardBody>
          </Card>
        ) : null}

        {references.length > 0 ? (
          <Card>
            <CardHeader title="แหล่งอ้างอิงของบทเรียน" description="สถานะการตรวจสอบแสดงตามความจริง — รายการที่ยังไม่ตรวจสอบต้องตรวจก่อนอ้างต่อ" />
            <CardBody className="flex flex-col divide-y divide-border/60">
              {references.map((r) => (
                <div key={r!.id} className="flex items-start justify-between gap-3 py-2.5 text-xs first:pt-0 last:pb-0">
                  <div>
                    <p className="font-medium text-text">{r!.title}</p>
                    <p className="mt-0.5 text-muted">
                      {[r!.author, r!.year].filter(Boolean).join(" · ")}
                      {r!.doi ? ` · doi:${r!.doi}` : ""}
                    </p>
                    {r!.note ? <p className="mt-0.5 text-muted/80">{r!.note}</p> : null}
                  </div>
                  <VerificationBadge status={r!.verificationStatus} />
                </div>
              ))}
            </CardBody>
          </Card>
        ) : null}

        {related.length > 0 || concepts.length > 0 ? (
          <Card>
            <CardHeader title="ความเชื่อมโยง · Connections" />
            <CardBody className="flex flex-col gap-4">
              {related.length > 0 ? (
                <div className="flex flex-col gap-1">
                  {related.map((l) => {
                    const d = getDiscipline(l.disciplineId);
                    return (
                      <Link
                        key={l.id}
                        href={isReadable(l) ? `/lessons/${l.id}` : `/curriculum/${l.disciplineId}#${l.topicId}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-elevated/80"
                      >
                        <span className="font-medium text-text">{l.titleTh}</span>
                        <span className="flex items-center gap-2 text-[11px] text-muted">
                          {d?.id !== lesson.disciplineId ? <Badge tone="info">{d?.titleTh}</Badge> : null}
                          {!isReadable(l) ? "วางแผน" : null}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : null}
              {concepts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {concepts.map((c) => (
                    <Link
                      key={c!.id}
                      href={`/library/${c!.id}`}
                      className="rounded-full border border-border bg-elevated/40 px-3 py-1 text-xs text-muted transition-colors hover:border-accent/50 hover:text-text"
                    >
                      {c!.titleTh}
                    </Link>
                  ))}
                </div>
              ) : null}
            </CardBody>
          </Card>
        ) : null}

        <Card id="notes">
          <CardHeader title={`โน้ตของฉัน (${notes.length})`} description="รองรับ Markdown — เนื้อหาถูกกรองเพื่อความปลอดภัย" />
          <CardBody className="flex flex-col gap-4">
            {notes.map((n) => (
              <div key={n.id} className="rounded-lg border border-border/85 bg-bg/45 p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-text">{n.title}</p>
                  <form action={deleteNote}>
                    <input type="hidden" name="id" value={n.id} />
                    <ConfirmSubmit message="ลบโน้ตนี้?">ลบ</ConfirmSubmit>
                  </form>
                </div>
                <p className="text-[11px] text-muted">{formatDateTime(n.updatedAt, settings.timezone)}</p>
                <Prose html={renderUserMarkdown(n.body)} className="mt-2" />
              </div>
            ))}
            <form action={createNote} className="flex flex-col gap-3">
              <input type="hidden" name="lessonId" value={lesson.id} />
              <Field label="หัวข้อโน้ต" htmlFor="note-title">
                <Input id="note-title" name="title" required maxLength={200} placeholder="เช่น ข้อสังเกตจากกรณีศึกษา" />
              </Field>
              <Field label="เนื้อหา" htmlFor="note-body">
                <Textarea id="note-body" name="body" rows={4} maxLength={50000} />
              </Field>
              <Field label="แท็ก (คั่นด้วยจุลภาค)" htmlFor="note-tags">
                <Input id="note-tags" name="tags" maxLength={400} />
              </Field>
              <div>
                <SubmitButton size="sm">บันทึกโน้ต</SubmitButton>
              </div>
            </form>
          </CardBody>
        </Card>

        {body ? (
          <div className="surface-card flex flex-col items-center gap-3.5 rounded-2xl border border-accent/30 bg-gradient-to-b from-accent/8 to-surface px-6 py-7 text-center">
            <CompleteButton lessonId={lesson.id} completed={completed} />
            <Notice>
              การเรียนจบเป็นความคืบหน้า (progress) ไม่ใช่ความเชี่ยวชาญ (mastery) — ระดับความเชี่ยวชาญเปลี่ยนได้เฉพาะจากการประเมินพร้อมหลักฐานใน{" "}
              <Link href={`/progress/mastery?discipline=${lesson.disciplineId}`} className="text-accent underline">
                Mastery Tracker
              </Link>
            </Notice>
          </div>
        ) : null}

        <nav className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/lessons/${prev.id}`}
              className="surface-card group flex items-center gap-3 rounded-2xl border border-border/85 bg-surface/90 px-4 py-3.5 transition-all hover:-translate-y-0.5 hover:border-accent/45"
            >
              <ArrowLeft className="size-4 shrink-0 text-muted transition-transform group-hover:-translate-x-0.5 group-hover:text-accent" />
              <div className="min-w-0">
                <p className="text-[10.5px] uppercase tracking-wider text-muted">บทก่อนหน้า</p>
                <p className="truncate text-sm font-medium text-text">{prev.titleTh}</p>
              </div>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/lessons/${next.id}`}
              className="surface-card group flex items-center justify-end gap-3 rounded-2xl border border-border/85 bg-surface/90 px-4 py-3.5 text-right transition-all hover:-translate-y-0.5 hover:border-accent/45"
            >
              <div className="min-w-0">
                <p className="text-[10.5px] uppercase tracking-wider text-muted">บทถัดไป</p>
                <p className="truncate text-sm font-medium text-text">{next.titleTh}</p>
              </div>
              <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </div>
  );
}
