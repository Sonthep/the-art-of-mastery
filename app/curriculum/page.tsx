import Link from "next/link";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import { getDisciplines, disciplineStats, isReadable, lessonsOf, registry } from "@/lib/content/registry";
import { normalize } from "@/lib/content/search";
import { LEVELS } from "@/lib/domain/constants";
import { getBookmarkSet, getProgressMap } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/form";
import { Button, buttonVariants } from "@/components/ui/button";
import { EmptyState, PageHeader, ProgressBar } from "@/components/ui/misc";
import { DisciplineIcon } from "@/components/discipline-icon";
import { LessonRow } from "@/components/lesson-row";

export const metadata = { title: "Curriculum" };

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function CurriculumPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = one(sp.q).trim();
  const discipline = one(sp.discipline);
  const level = one(sp.level);
  const status = one(sp.status);
  const hasDrafts = Object.values(registry.lessons).some((l) => l.publicationStatus === "draft");
  const hasPlanned = Object.values(registry.lessons).some((l) => l.publicationStatus === "planned");
  const mine = one(sp.mine);
  const filtering = Boolean(q || discipline || level || status || mine);

  const { user } = await getContext();
  const [progress, bookmarks] = await Promise.all([getProgressMap(user.id), getBookmarkSet(user.id, "lesson")]);

  const nq = normalize(q);
  const results = filtering
    ? lessonsOf((l) => {
        if (discipline && l.disciplineId !== discipline) return false;
        if (level && String(l.level) !== level) return false;
        if (status === "available" && !isReadable(l)) return false;
        if ((status === "draft" || status === "published") && l.publicationStatus !== status) return false;
        if (status === "planned" && l.publicationStatus !== "planned") return false;
        const p = progress.get(l.id);
        if (mine === "bookmarked" && !bookmarks.has(l.id)) return false;
        if (mine === "completed" && p?.status !== "completed") return false;
        if (mine === "in_progress" && (!p || p.status === "completed")) return false;
        if (mine === "not_started" && p) return false;
        if (nq) {
          const topic = registry.topics[l.topicId];
          const hay = normalize(`${l.title} ${l.titleTh} ${l.description} ${l.tags.join(" ")} ${topic?.title ?? ""} ${topic?.titleTh ?? ""}`);
          if (!nq.split(/\s+/).every((t) => hay.includes(t))) return false;
        }
        return true;
      })
    : [];
  const pageSize = 50;
  const pages = Math.ceil(results.length / pageSize);
  const page = Math.max(1, Math.min(pages, Math.floor(Number(one(sp.page))) || 1));
  const pageHref = (n: number) => {
    const params = new URLSearchParams({ q, discipline, level, status, mine, page: String(n) });
    return `/curriculum?${params}`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Curriculum Explorer"
        title="หลักสูตร 13 ศาสตร์"
        description="ศาสตร์ → โมดูล → หัวข้อ → บทเรียน → แบบฝึก → การประเมิน · บทเรียนแต่ละบทมีที่อยู่เดียว (canonical) และเชื่อมโยงข้ามศาสตร์"
      />

      <form
        className="surface-card mb-8 grid gap-2.5 rounded-2xl border border-border/90 bg-surface/95 p-4 sm:grid-cols-2 lg:grid-cols-6 sm:p-5"
        method="get"
      >
        <Input name="q" defaultValue={q} placeholder="ค้นหาบทเรียน คำสำคัญ หรือหัวข้อ…" className="lg:col-span-2" aria-label="ค้นหา" />
        <Select name="discipline" defaultValue={discipline} aria-label="ศาสตร์">
          <option value="">ทุกศาสตร์</option>
          {getDisciplines().map((d) => (
            <option key={d.id} value={d.id}>
              {d.number}. {d.titleTh}
            </option>
          ))}
        </Select>
        <Select name="level" defaultValue={level} aria-label="ระดับ">
          <option value="">ทุกระดับ</option>
          {LEVELS.map((l) => (
            <option key={l.value} value={l.value}>
              {l.value}. {l.labelTh} · {l.label}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status} aria-label="สถานะเนื้อหา">
          <option value="">ทุกสถานะ</option>
          <option value="available">เปิดอ่านได้ทั้งหมด</option>
          <option value="published">เผยแพร่แล้ว</option>
          {hasDrafts || status === "draft" ? <option value="draft">ฉบับร่าง</option> : null}
          {hasPlanned || status === "planned" ? <option value="planned">วางแผน</option> : null}
        </Select>
        <Select name="mine" defaultValue={mine} aria-label="ความก้าวหน้าของฉัน">
          <option value="">ความก้าวหน้าทั้งหมด</option>
          <option value="not_started">ยังไม่เริ่ม</option>
          <option value="in_progress">กำลังเรียน</option>
          <option value="completed">เรียนจบแล้ว</option>
          <option value="bookmarked">บุ๊กมาร์ก</option>
        </Select>
        <div className="flex items-center justify-between gap-2 pt-1 sm:col-span-2 lg:col-span-6">
          <div className="hidden flex-wrap items-center gap-1.5 text-[11px] text-muted sm:flex">
            <SlidersHorizontal className="size-3.5 text-accent/80" />
            <span>ทางลัด:</span>
            <Link href="/curriculum?mine=in_progress" className="rounded-full border border-border px-2.5 py-0.5 hover:border-accent/45 hover:text-text">
              กำลังเรียน
            </Link>
            <Link href="/curriculum?mine=bookmarked" className="rounded-full border border-border px-2.5 py-0.5 hover:border-accent/45 hover:text-text">
              บุ๊กมาร์ก
            </Link>
            <Link href="/curriculum?level=1" className="rounded-full border border-border px-2.5 py-0.5 hover:border-accent/45 hover:text-text">
              ระดับพื้นฐาน
            </Link>
          </div>
          <div className="ml-auto flex gap-2">
            {filtering ? (
              <Link href="/curriculum" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                ล้างตัวกรอง
              </Link>
            ) : null}
            <Button type="submit" variant="primary" size="sm">
              กรอง
            </Button>
          </div>
        </div>
      </form>

      {filtering ? (
        <section>
          <p className="mb-3 text-xs font-medium text-muted">พบ {results.length} บทเรียน</p>
          {results.length === 0 ? (
            <EmptyState title="ไม่พบบทเรียนตามเงื่อนไข" description="ลองเปลี่ยนตัวกรองหรือคำค้นหา" />
          ) : (
            <Card className="divide-y divide-border/70 p-2">
              {results.slice((page - 1) * pageSize, page * pageSize).map((l) => (
                <LessonRow
                  key={l.id}
                  lesson={l}
                  progress={progress.get(l.id)}
                  bookmarked={bookmarks.has(l.id)}
                  showDiscipline={registry.disciplines.find((d) => d.id === l.disciplineId)?.titleTh}
                />
              ))}
            </Card>
          )}
          {pages > 1 && (
            <nav aria-label="หน้าผลการค้นหา" className="mt-5 flex flex-wrap justify-center gap-1.5">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link
                  key={n}
                  href={pageHref(n)}
                  aria-current={n === page ? "page" : undefined}
                  className={buttonVariants({ variant: n === page ? "primary" : "ghost", size: "sm" })}
                >
                  {n}
                </Link>
              ))}
            </nav>
          )}
        </section>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {getDisciplines().map((d) => {
            const stats = disciplineStats(d.id);
            const done = [...progress.values()].filter((p) => p.disciplineId === d.id && p.status === "completed").length;
            const pct = stats.readable ? Math.round((done / stats.readable) * 100) : 0;
            return (
              <Link
                key={d.id}
                href={`/curriculum/${d.id}`}
                className="surface-card group flex flex-col rounded-2xl border border-border/90 bg-surface/95 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/50"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex size-11 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent transition-colors group-hover:border-accent/50 group-hover:bg-accent/15">
                    <DisciplineIcon name={d.icon} className="size-5.5" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-md bg-elevated/80 px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted">
                      {String(d.number).padStart(2, "0")}
                    </span>
                    <ArrowUpRight className="size-4 text-muted/60 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent" />
                  </div>
                </div>
                <h2 className="mt-4 font-serif text-lg font-semibold text-text transition-colors group-hover:text-accent-strong">
                  {d.titleTh}
                </h2>
                <p className="text-xs text-muted">{d.title}</p>
                {d.tagline ? <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted/90">{d.tagline}</p> : null}
                <div className="mt-auto pt-5">
                  <div className="mb-2 flex items-center justify-between text-[11px] text-muted">
                    <span>
                      {d.moduleIds.length} โมดูล · {stats.total} บท
                    </span>
                    <span className="tabular-nums">
                      เผยแพร่ {stats.published}
                      {stats.drafts ? ` · ร่าง ${stats.drafts}` : ""} · จบ {done}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <ProgressBar value={pct} className="flex-1" />
                    <span className="font-mono text-[10.5px] tabular-nums text-muted">{pct}%</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
