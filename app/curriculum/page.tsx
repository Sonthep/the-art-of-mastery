import Link from "next/link";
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

      <form className="mb-8 grid gap-2 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-6" method="get">
        <Input name="q" defaultValue={q} placeholder="ค้นหาบทเรียน…" className="lg:col-span-2" aria-label="ค้นหา" />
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
        <div className="flex gap-2 sm:col-span-2 lg:col-span-6 lg:justify-end">
          {filtering ? (
            <Link href="/curriculum" className={buttonVariants({ variant: "ghost", size: "sm" })}>
              ล้างตัวกรอง
            </Link>
          ) : null}
          <Button type="submit" variant="primary" size="sm">
            กรอง
          </Button>
        </div>
      </form>

      {filtering ? (
        <section>
          <p className="mb-3 text-xs text-muted">พบ {results.length} บทเรียน</p>
          {results.length === 0 ? (
            <EmptyState title="ไม่พบบทเรียนตามเงื่อนไข" description="ลองเปลี่ยนตัวกรองหรือคำค้นหา" />
          ) : (
            <Card className="divide-y divide-border p-2">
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
            <nav aria-label="หน้าผลการค้นหา" className="mt-4 flex flex-wrap justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={pageHref(n)} aria-current={n === page ? "page" : undefined}
                  className={buttonVariants({ variant: n === page ? "primary" : "ghost", size: "sm" })}>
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
            return (
              <Link
                key={d.id}
                href={`/curriculum/${d.id}`}
                className="group flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40"
              >
                <div className="flex items-start justify-between">
                  <DisciplineIcon name={d.icon} className="size-6 text-accent" />
                  <span className="font-mono text-[11px] text-muted">{String(d.number).padStart(2, "0")}</span>
                </div>
                <h2 className="mt-4 font-serif text-lg font-semibold text-text">{d.titleTh}</h2>
                <p className="text-xs text-muted">{d.title}</p>
                {d.tagline ? <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted">{d.tagline}</p> : null}
                <div className="mt-auto pt-5">
                  <div className="mb-1.5 flex justify-between text-[11px] text-muted">
                    <span>
                      {d.moduleIds.length} โมดูล · {stats.total} บท
                    </span>
                    <span>
                      เผยแพร่ {stats.published}{stats.drafts ? ` · ร่าง ${stats.drafts}` : ""} · จบ {done}
                    </span>
                  </div>
                  <ProgressBar value={stats.readable ? (done / stats.readable) * 100 : 0} />
                </div>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
