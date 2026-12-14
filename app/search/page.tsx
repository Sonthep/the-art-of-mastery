import Link from "next/link";
import { search } from "@/lib/content/search";
import { requireUser } from "@/lib/server/session";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { EmptyState, PageHeader } from "@/components/ui/misc";

export const metadata = { title: "Search" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const KIND: Record<string, string> = { lesson: "บทเรียน", topic: "หัวข้อ", module: "โมดูล", discipline: "ศาสตร์", concept: "คลังความรู้", path: "เส้นทาง" };

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const hits = q ? search(q, { limit: 100 }) : [];
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader eyebrow="Search" title="ค้นหา" description="ค้นหาแบบเต็มข้อความในศาสตร์ โมดูล หัวข้อ บทเรียน แนวคิด และเส้นทางการเรียน" />
      <form method="get" className="mb-6 flex gap-2">
        <Input name="q" defaultValue={q} autoFocus placeholder="พิมพ์คำค้น ไทยหรืออังกฤษ…" aria-label="คำค้น" />
        <Button type="submit" variant="primary">ค้นหา</Button>
      </form>
      {q && hits.length === 0 ? <EmptyState title={`ไม่พบผลลัพธ์สำหรับ “${q}”`} /> : null}
      {hits.length > 0 ? <p className="mb-3 text-xs text-muted">{hits.length} ผลลัพธ์</p> : null}
      <ul className="flex flex-col gap-2">
        {hits.map((h) => (
          <li key={h.ref}>
            <Link href={h.href} className="block rounded-xl border border-border bg-surface px-4 py-3 hover:border-accent/40">
              <div className="flex items-center gap-2">
                <Badge tone="accent">{KIND[h.kind] ?? h.kind}</Badge>
                {h.kind === "lesson" && h.status ? <StatusBadge status={h.status} /> : null}
              </div>
              <p className="mt-1.5 text-sm text-text">
                {h.titleTh} <span className="text-xs text-muted">· {h.title}</span>
              </p>
              {h.snippet ? <p className="mt-1 line-clamp-2 text-xs text-muted">{h.snippet}</p> : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
