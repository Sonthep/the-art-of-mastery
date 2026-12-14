import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getConcept, getDiscipline, getLesson } from "@/lib/content/registry";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { JOURNAL_TYPES } from "@/lib/domain/constants";
import { deleteJournalEntry, updateJournalEntry } from "@/lib/actions/journal";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { formatDate, formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { PageHeader, Prose } from "@/components/ui/misc";
import { ConfirmSubmit } from "@/components/ui/submit";
import { JournalForm } from "@/components/journal/journal-form";

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function JournalEntryPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: SP }) {
  const { id } = await params;
  const sp = await searchParams;
  const { user, settings, today } = await getContext();
  const entry = await getDb().query.journalEntries.findFirst({
    where: and(eq(schema.journalEntries.id, id), eq(schema.journalEntries.userId, user.id)),
  });
  if (!entry) notFound();
  const editing = sp.edit === "1";
  const lesson = entry.lessonId ? getLesson(entry.lessonId) : null;
  const concept = entry.conceptId ? getConcept(entry.conceptId) : null;
  const discipline = entry.disciplineId ? getDiscipline(entry.disciplineId) : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <nav className="mb-4 text-xs text-muted">
        <Link href="/journal" className="hover:text-text">บันทึก</Link> / {entry.title}
      </nav>
      {editing ? (
        <Card>
          <CardBody>
            <JournalForm action={updateJournalEntry} today={today} entry={entry} />
          </CardBody>
        </Card>
      ) : (
        <>
          <PageHeader
            eyebrow={`${JOURNAL_TYPES.find((t) => t.key === entry.entryType)?.labelTh ?? entry.entryType} · ${formatDate(entry.entryDate)}`}
            title={entry.title}
            actions={
              <Link href={`/journal/${entry.id}?edit=1`} className={buttonVariants({ variant: "secondary", size: "sm" })}>
                แก้ไข
              </Link>
            }
          />
          <div className="mb-6 flex flex-wrap gap-2 text-xs">
            {discipline ? <Badge tone="info">{discipline.titleTh}</Badge> : null}
            {lesson ? (
              <Link href={`/lessons/${lesson.id}`}>
                <Badge tone="accent">{lesson.titleTh}</Badge>
              </Link>
            ) : null}
            {concept ? (
              <Link href={`/library/${concept.id}`}>
                <Badge tone="accent">{concept.titleTh}</Badge>
              </Link>
            ) : null}
            {parseJsonArray(entry.tags).map((t) => (
              <Badge key={t}>#{t}</Badge>
            ))}
          </div>
          <article className="rounded-xl border border-border bg-surface p-6">
            <Prose html={renderUserMarkdown(entry.body)} className="font-serif text-[15px]" />
          </article>
          <div className="mt-4 flex items-center justify-between text-[11px] text-muted">
            <span>แก้ไขล่าสุด {formatDateTime(entry.updatedAt, settings.timezone)}</span>
            <form action={deleteJournalEntry}>
              <input type="hidden" name="id" value={entry.id} />
              <ConfirmSubmit message="ลบบันทึกนี้?">ลบบันทึก</ConfirmSubmit>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
