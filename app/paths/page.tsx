import Link from "next/link";
import { registry } from "@/lib/content/registry";
import { levelLabel } from "@/lib/domain/constants";
import { getProgressMap } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { PageHeader, ProgressBar } from "@/components/ui/misc";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "Learning Paths" };

export default async function PathsPage() {
  const { user } = await getContext();
  const progress = await getProgressMap(user.id);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <PageHeader
        eyebrow="Learning Paths"
        title="เส้นทางการเรียน"
        description="ลำดับบทเรียนที่คัดเรียงข้ามศาสตร์ — ทุกขั้นชี้ไปยังบทเรียนต้นฉบับ (canonical) ไม่มีเนื้อหาซ้ำ"
      />
      <Link
        href="/paths/roadmap"
        className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-accent/30 bg-accent/5 px-5 py-4 transition-colors hover:border-accent/60"
      >
        <span>
          <span className="block font-serif text-base font-semibold text-text">แผนที่การเรียน · Mastery Roadmap</span>
          <span className="text-xs text-muted">6 ระยะจากรากฐานสู่การบูรณาการ · Skill Tree · ลำดับที่แนะนำพร้อมเหตุผล · ความสัมพันธ์ของบทเรียน</span>
        </span>
        <span className="text-accent" aria-hidden="true">→</span>
      </Link>
      <div className="grid gap-4 md:grid-cols-2">
        {registry.paths.map((p) => {
          const done = p.steps.filter((s) => progress.get(s.lessonId)?.status === "completed").length;
          const available = p.steps.filter((s) => registry.lessons[s.lessonId]?.publicationStatus === "published").length;
          return (
            <Link key={p.id} href={`/paths/${p.id}`} className="flex flex-col rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40">
              <Badge tone="accent" className="self-start">{levelLabel(p.level)}</Badge>
              <h2 className="mt-3 font-serif text-lg font-semibold text-text">{p.titleTh}</h2>
              <p className="text-xs text-muted">{p.title}</p>
              <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted">{p.description}</p>
              <div className="mt-auto pt-4">
                <p className="mb-1.5 text-[11px] text-muted">
                  {p.steps.length} ขั้น · พร้อมเรียน {available} · จบแล้ว {done}
                </p>
                <ProgressBar value={(done / p.steps.length) * 100} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
