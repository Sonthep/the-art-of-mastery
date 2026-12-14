import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getLesson } from "@/lib/content/registry";
import { renderUserMarkdown } from "@/lib/content/user-markdown";
import { createNote, deleteNote, updateNote } from "@/lib/actions/lessons";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { formatDateTime } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/form";
import { EmptyState, PageHeader, Prose } from "@/components/ui/misc";
import { ConfirmSubmit, SubmitButton } from "@/components/ui/submit";

export const metadata = { title: "Notes" };

export default async function NotesPage() {
  const { user, settings } = await getContext();
  const notes = await getDb().select().from(schema.notes).where(eq(schema.notes.userId, user.id)).orderBy(desc(schema.notes.updatedAt)).limit(300);
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader eyebrow="Notes" title="โน้ตทั้งหมด" description="โน้ตจากบทเรียนและโน้ตอิสระ" />
      <Card className="mb-6">
        <CardHeader title="โน้ตใหม่" />
        <CardBody>
          <form action={createNote} className="flex flex-col gap-3">
            <Field label="หัวข้อ" htmlFor="title">
              <Input id="title" name="title" required maxLength={200} />
            </Field>
            <Field label="เนื้อหา (Markdown)" htmlFor="body">
              <Textarea id="body" name="body" rows={4} />
            </Field>
            <Field label="แท็ก" htmlFor="tags">
              <Input id="tags" name="tags" maxLength={400} />
            </Field>
            <div>
              <SubmitButton size="sm">บันทึก</SubmitButton>
            </div>
          </form>
        </CardBody>
      </Card>
      {notes.length === 0 ? <EmptyState title="ยังไม่มีโน้ต" /> : null}
      <div className="flex flex-col gap-3">
        {notes.map((n) => {
          const lesson = n.lessonId ? getLesson(n.lessonId) : null;
          return (
            <details key={n.id} className="rounded-xl border border-border bg-surface p-4">
              <summary className="cursor-pointer">
                <span className="text-sm text-text">{n.title}</span>
                <span className="ml-2 text-[11px] text-muted">{formatDateTime(n.updatedAt, settings.timezone)}</span>
                {lesson ? (
                  <Link href={`/lessons/${lesson.id}#notes`} className="ml-2">
                    <Badge tone="accent">{lesson.titleTh}</Badge>
                  </Link>
                ) : null}
                {parseJsonArray(n.tags).map((t) => (
                  <Badge key={t} className="ml-1">#{t}</Badge>
                ))}
              </summary>
              <Prose html={renderUserMarkdown(n.body)} className="mt-3" />
              <form action={updateNote} className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                <input type="hidden" name="id" value={n.id} />
                <Input name="title" required maxLength={200} defaultValue={n.title} aria-label="หัวข้อ" />
                <Textarea name="body" rows={4} defaultValue={n.body} aria-label="เนื้อหา" />
                <Input name="tags" maxLength={400} defaultValue={parseJsonArray(n.tags).join(", ")} aria-label="แท็ก" />
                <div className="flex items-center justify-between">
                  <SubmitButton size="sm" variant="secondary">บันทึก</SubmitButton>
                </div>
              </form>
              <form action={deleteNote} className="mt-2 flex justify-end">
                <input type="hidden" name="id" value={n.id} />
                <ConfirmSubmit message="ลบโน้ตนี้?">ลบ</ConfirmSubmit>
              </form>
            </details>
          );
        })}
      </div>
    </div>
  );
}
