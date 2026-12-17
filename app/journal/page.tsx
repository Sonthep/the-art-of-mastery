import Link from "next/link";
import { and, desc, eq, or, sql, type SQL } from "drizzle-orm";
import { Plus } from "lucide-react";
import { JOURNAL_TYPES } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { parseJsonArray } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { formatDate } from "@/lib/utils/dates";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";

export const metadata = { title: "Journal" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function JournalPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const type = one(sp.type);
  const q = one(sp.q).trim().slice(0, 100);
  const { user } = await getContext();
  const conds: SQL[] = [eq(schema.journalEntries.userId, user.id)];
  if (type) conds.push(eq(schema.journalEntries.entryType, type));
  // instr() instead of LIKE: D1 rejects LIKE patterns over 50 bytes (≈16 Thai characters),
  // and the search text is matched literally (no % / _ wildcards). lower() keeps ASCII case-insensitivity.
  if (q)
    conds.push(
      or(
        sql`instr(lower(${schema.journalEntries.title}), lower(${q})) > 0`,
        sql`instr(lower(${schema.journalEntries.body}), lower(${q})) > 0`,
      )!,
    );
  const entries = await getDb()
    .select()
    .from(schema.journalEntries)
    .where(and(...conds))
    .orderBy(desc(schema.journalEntries.entryDate), desc(schema.journalEntries.createdAt))
    .limit(200);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Journal"
        title="บันทึก"
        description="สะท้อนคิด บันทึกการตัดสินใจ วิเคราะห์ความผิดพลาด และเก็บการตระหนักรู้ — เป็นวัตถุดิบของปัญญาเชิงปฏิบัติ"
        actions={
          <Link href={`/journal/new${type ? `?type=${type}` : ""}`} className={buttonVariants({ variant: "primary" })}>
            <Plus /> บันทึกใหม่
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href="/journal" className={`rounded-full border px-3 py-1 text-xs ${!type ? "border-accent/60 text-accent" : "border-border text-muted hover:text-text"}`}>
          ทั้งหมด
        </Link>
        {JOURNAL_TYPES.map((t) => (
          <Link
            key={t.key}
            href={`/journal?type=${t.key}`}
            className={`rounded-full border px-3 py-1 text-xs ${type === t.key ? "border-accent/60 text-accent" : "border-border text-muted hover:text-text"}`}
          >
            {t.labelTh}
          </Link>
        ))}
      </div>
      <form className="mb-6 flex gap-2" method="get">
        {type ? <input type="hidden" name="type" value={type} /> : null}
        <Input name="q" defaultValue={q} placeholder="ค้นหาในบันทึก…" aria-label="ค้นหาในบันทึก" />
        <Button type="submit" size="md">ค้นหา</Button>
      </form>
      {entries.length === 0 ? (
        <EmptyState title="ยังไม่มีบันทึก" description="เริ่มจากสะท้อนคิดประจำวันสั้น ๆ 5 นาที" />
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => (
            <li key={e.id}>
              <Link href={`/journal/${e.id}`} className="block rounded-xl border border-border bg-surface px-5 py-4 transition-colors hover:border-accent/40">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="accent">{JOURNAL_TYPES.find((t) => t.key === e.entryType)?.labelTh ?? e.entryType}</Badge>
                  <span className="text-[11px] text-muted">{formatDate(e.entryDate)}</span>
                  {parseJsonArray(e.tags).map((t) => (
                    <Badge key={t}>#{t}</Badge>
                  ))}
                </div>
                <p className="mt-2 text-sm font-medium text-text">{e.title}</p>
                {e.body ? <p className="mt-1 line-clamp-2 text-xs text-muted">{e.body.replace(/[#*_>`[\]]/g, "")}</p> : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
