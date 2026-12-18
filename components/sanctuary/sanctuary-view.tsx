import Link from "next/link";
import { ArrowRight, BookOpen, LayoutDashboard } from "lucide-react";
import { disciplineLessons, disciplineStats, getDisciplines, readableLessons, registry } from "@/lib/content/registry";
import { getProgressMap } from "@/lib/server/data";
import { getContext } from "@/lib/server/user-settings";
import { DisciplineIcon } from "@/components/discipline-icon";
import {
  DisciplineMotif,
  KnowledgeMapDiagram,
  LaurelCorner,
  MasteryEmblem,
  PathwayIcon,
  PillarEmblem,
} from "@/components/brand/sacred-geometry";
import { PhilosophicalQuoteBanner, SanctuaryHeroBackdrop, SanctuaryImmersiveBar } from "./sanctuary-controls";

const THREE_PILLARS = [
  {
    kind: "self-knowledge" as const,
    title: "Self-Knowledge",
    titleTh: "รู้จักตน",
    description: "เข้าใจธรรมชาติของตนเอง ความคิด แรงจูงใจ จุดแข็ง และข้อจำกัด",
    href: "/curriculum/self-mastery",
  },
  {
    kind: "discipline" as const,
    title: "Discipline",
    titleTh: "วินัยและการฝึก",
    description: "พัฒนาความสามารถผ่านการฝึกฝนอย่างมีระบบและสม่ำเสมอ",
    href: "/training",
  },
  {
    kind: "transcendence" as const,
    title: "Transcendence",
    titleTh: "ปัญญาและความหมาย",
    description: "ก้าวข้ามข้อจำกัดของตนเอง เชื่อมโยงองค์ความรู้ และดำเนินชีวิตอย่างมีความหมาย",
    href: "/curriculum/wisdom",
  },
];

const DISCIPLINE_IMAGES: Partial<Record<string, string>> = {
  wisdom: "/images/card-wisdom.jpg",
  thinking: "/images/card-thinking.jpg",
  learning: "/images/card-learning.jpg",
  strategy: "/images/card-strategy.jpg",
  expression: "/images/card-expression.jpg",
};

function getKeyConceptsForDiscipline(disciplineId: string, moduleIds: string[]): string[] {
  const concepts = registry.concepts
    .filter((c) => c.disciplines.includes(disciplineId))
    .slice(0, 3)
    .map((c) => c.title);
  if (concepts.length >= 2) return concepts;

  const moduleTitles = moduleIds
    .map((id) => registry.modules[id]?.title)
    .filter((t): t is string => Boolean(t))
    .slice(0, 3);
  return [...new Set([...concepts, ...moduleTitles])].slice(0, 3);
}

export async function SanctuaryView() {
  const { user } = await getContext();
  const progress = await getProgressMap(user.id);
  const disciplines = getDisciplines();
  const readable = readableLessons();
  const pathways = registry.paths;

  return (
    <div className="animate-wisdom-fade mx-auto max-w-6xl px-4 pb-16 pt-4 sm:px-6 lg:pt-6">
      <SanctuaryImmersiveBar />

      {/* ==================== SECTION 1 — CINEMATIC HERO ==================== */}
      <section className="surface-elevated relative overflow-hidden rounded-2xl border border-accent/30 bg-[#11120f]">
        <SanctuaryHeroBackdrop />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 54% 88% at 50% 48%, rgba(17,18,15,0.84) 0%, rgba(17,18,15,0.46) 58%, rgba(17,18,15,0.78) 100%), linear-gradient(180deg, rgba(17,18,15,0.52) 0%, rgba(17,18,15,0.18) 46%, rgba(17,18,15,0.95) 100%)",
          }}
        />

        <div className="relative z-10 flex flex-col items-center px-6 py-14 text-center sm:px-10 sm:py-20 lg:py-24">
          <MasteryEmblem
            showRays
            className="animate-wisdom-glow mb-6 size-22 text-[#d6c39e] sm:size-26"
          />

          <p className="inline-flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.28em] text-[#d6c39e] sm:text-[11.5px]">
            <span className="h-px w-8 bg-[#b8a17a]/55 sm:w-12" aria-hidden />
            The Pursuit of Human Potential
            <span className="h-px w-8 bg-[#b8a17a]/55 sm:w-12" aria-hidden />
          </p>

          <h1 className="mt-4 font-serif text-4xl font-medium tracking-wide text-[#eae5d8] sm:text-6xl">
            The Art of Mastery
          </h1>

          <p className="mt-3 font-serif text-lg italic tracking-wide text-[#d6c39e] sm:text-2xl">
            Know yourself. Master yourself. Transcend yourself.
          </p>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#d4cec0] sm:text-base">
            ศาสตร์แห่งความเชี่ยวชาญ เพื่อการพัฒนาศักยภาพมนุษย์อย่างรอบด้าน
          </p>

          <p className="mt-2 font-mono text-[11px] tracking-wider text-[#b8a17a]/85">
            {disciplines.length} ศาสตร์ · {readable.length} บทเรียน · {registry.concepts.length} แนวคิดในคลังความรู้
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2.5 rounded-lg bg-gradient-to-b from-[#d6c39e] to-[#b8a17a] px-6 text-sm font-semibold text-[#11120f] shadow-[0_6px_24px_-8px_rgba(184,161,122,0.55)] transition-all duration-150 hover:brightness-105 active:scale-[0.985]"
            >
              <LayoutDashboard className="size-4" />
              เข้าสู่แดชบอร์ด
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/curriculum"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#b8a17a]/55 bg-[#11120f]/75 px-6 text-sm font-medium text-[#eae5d8] backdrop-blur-xs transition-all duration-150 hover:border-[#d6c39e] hover:bg-[#1e201a]/90"
            >
              <BookOpen className="size-4 text-[#d6c39e]" />
              สำรวจหลักสูตร
            </Link>
          </div>
        </div>
      </section>

      {/* ==================== SECTION 2 — THE THREE PILLARS ==================== */}
      <section className="mt-14" aria-labelledby="pillars-heading">
        <div className="mb-6 flex items-center justify-center gap-4">
          <span className="h-px max-w-32 flex-1 bg-gradient-to-r from-transparent to-accent/45" aria-hidden />
          <h2 id="pillars-heading" className="text-[11px] font-semibold uppercase tracking-[0.26em] text-accent">
            The Three Pillars · เสาหลักทั้งสาม
          </h2>
          <span className="h-px max-w-32 flex-1 bg-gradient-to-l from-transparent to-accent/45" aria-hidden />
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {THREE_PILLARS.map((pillar) => (
            <Link
              key={pillar.kind}
              href={pillar.href}
              className="surface-card paper-grain group relative flex items-start gap-4 overflow-hidden rounded-2xl border border-accent/22 bg-surface/95 p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/55"
            >
              <PillarEmblem kind={pillar.kind} className="mt-0.5 transition-transform duration-300 group-hover:scale-105" />
              <div className="relative z-10 min-w-0 flex-1">
                <h3 className="font-serif text-xl font-medium tracking-wide text-text transition-colors group-hover:text-accent-strong">
                  {pillar.title}
                </h3>
                <p className="mt-0.5 text-xs font-medium text-accent">{pillar.titleTh}</p>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">{pillar.description}</p>
              </div>
              <LaurelCorner className="absolute right-1 bottom-0.5 h-12 w-20 transition-opacity duration-300 group-hover:opacity-90" />
            </Link>
          ))}
        </div>
      </section>

      <div className="gold-divider mt-16" aria-hidden />

      {/* ==================== SECTION 3 — THE CURRICULUM (ALL 13 DISCIPLINES) ==================== */}
      <section className="mt-14" aria-labelledby="curriculum-heading">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-accent">
              The Curriculum · หลักสูตรทั้ง {disciplines.length} ศาสตร์
            </p>
            <h2
              id="curriculum-heading"
              className="mt-2.5 font-serif text-3xl font-medium leading-tight text-text sm:text-4xl"
            >
              A Timeless Curriculum for a Higher Life
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              ผสานแก่นคิดจากปรัชญา จิตวิทยา และวิทยาการสมัยใหม่ สู่โครงสร้างการเรียนรู้และฝึกฝนครบทั้ง {disciplines.length} ศาสตร์ ({readable.length} บทเรียน) เพื่อพัฒนาศักยภาพมนุษย์อย่างเป็นระบบ
            </p>
          </div>
          <Link
            href="/curriculum"
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg border border-accent/40 bg-surface px-4 py-2 text-xs font-medium text-accent-strong transition-all hover:border-accent hover:bg-accent/10 lg:self-end"
          >
            เปิดหน้าหลักสูตรเต็ม <ArrowRight className="size-3.5" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {disciplines.map((d) => {
            const stats = disciplineStats(d.id);
            const lessons = disciplineLessons(d.id);
            const completed = lessons.filter((l) => progress.get(l.id)?.status === "completed").length;
            const concepts = getKeyConceptsForDiscipline(d.id, d.moduleIds);
            const image = DISCIPLINE_IMAGES[d.id];
            const num = String(d.number).padStart(2, "0");

            return (
              <Link
                key={d.id}
                href={`/curriculum/${d.id}`}
                className="surface-card group relative flex min-h-48 flex-col justify-between overflow-hidden rounded-2xl border border-accent/22 bg-[#141612] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/60"
              >
                {image ? (
                  <img
                    src={image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="pointer-events-none absolute inset-0 size-full object-cover opacity-65 transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <DisciplineMotif
                    disciplineId={d.id}
                    className="absolute inset-0 opacity-85 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(17,18,15,0.34) 0%, rgba(17,18,15,0.68) 52%, rgba(17,18,15,0.95) 100%)",
                  }}
                />

                {/* Card top row */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#b8a17a]/35 bg-[#11120f]/75 px-2.5 py-1 text-[10.5px] font-medium text-[#d6c39e] backdrop-blur-xs">
                    <DisciplineIcon name={d.icon} className="size-3.5 text-[#b8a17a]" />
                    <span className="font-mono">{num}</span>
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#11120f]/75 px-2.5 py-0.5 font-mono text-[10.5px] text-[#d6c39e]/90">
                    {completed > 0 ? `${completed}/${stats.total}` : `${stats.total}`} บทเรียน
                  </span>
                </div>

                {/* Card bottom content */}
                <div className="relative z-10 mt-8">
                  <h3 className="font-serif text-xl font-medium leading-snug text-[#eae5d8] transition-colors group-hover:text-[#d6c39e]">
                    {d.titleTh}
                  </h3>
                  <p className="mt-0.5 font-serif text-sm italic text-[#c9c3b4]">{d.title}</p>
                  {concepts.length > 0 ? (
                    <p className="mt-2.5 line-clamp-1 text-[10px] font-medium uppercase tracking-[0.14em] text-[#b8a17a]/90">
                      {concepts.join(" · ")}
                    </p>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="gold-divider mt-16" aria-hidden />

      {/* ==================== SECTION 4 — THE KNOWLEDGE MAP ==================== */}
      <section className="mt-14" aria-labelledby="map-heading">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-accent">
              The Knowledge Map · แผนที่ความรู้
            </p>
            <h2 id="map-heading" className="mt-2.5 font-serif text-3xl font-medium leading-tight text-text sm:text-4xl">
              A Connected Map of Wisdom and Practice
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              สำรวจความเชื่อมโยงของแนวคิด หลักการ และแบบฝึกข้ามศาสตร์ โดยมี Self-Mastery เป็นแกนกลาง เพื่อมองเห็นภาพรวมขององค์ความรู้และเดินตามเส้นทางที่เชื่อมโยงกัน
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/map"
                className="inline-flex items-center gap-2 rounded-lg border border-accent/45 bg-accent/10 px-4 py-2 text-xs font-medium text-accent-strong transition-colors hover:border-accent hover:bg-accent/18"
              >
                เปิดแผนที่ความรู้ <ArrowRight className="size-3.5" />
              </Link>
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-accent"
              >
                คลังความรู้ ({registry.concepts.length}) <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <KnowledgeMapDiagram />
          </div>

          <div className="lg:col-span-4">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
              Learning Paths · เส้นทางการเรียน
            </p>
            <div className="surface-card divide-y divide-border/80 rounded-2xl border border-border/85 bg-surface/90 px-4">
              {pathways.map((path, idx) => (
                <Link
                  key={path.id}
                  href={`/paths/${path.id}`}
                  className="group flex items-center gap-3.5 py-4 transition-colors"
                >
                  <PathwayIcon index={idx} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-base font-medium text-text group-hover:text-accent-strong">
                      {path.titleTh}
                    </p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                      {path.title} · {path.steps.length} ขั้นตอน
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              ))}
              <Link href="/paths" className="group flex items-center gap-3.5 py-4 transition-colors">
                <PathwayIcon index={2} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-base font-medium text-text group-hover:text-accent-strong">
                    เส้นทางการเรียนทั้งหมด
                  </p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">All Learning Paths & Guided Journeys</p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted transition-all group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== SECTION 5 — PHILOSOPHICAL REFLECTION ==================== */}
      <PhilosophicalQuoteBanner initialIndex={0} />

      {/* ==================== SECTION 6 — MINIMAL FOOTER ==================== */}
      <footer className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border/75 pt-7 text-xs text-muted sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
          <MasteryEmblem className="size-6 shrink-0" />
          <span className="font-serif text-base font-medium text-text">The Art of Mastery</span>
          <span className="hidden text-border sm:inline">|</span>
          <span className="hidden font-serif text-sm italic text-muted md:inline">
            Philosophy for a more conscious, capable, and meaningful life.
          </span>
        </div>
        <nav className="flex flex-wrap items-center justify-center gap-4" aria-label="Footer">
          <Link href="/dashboard" className="transition-colors hover:text-accent">Dashboard</Link>
          <Link href="/curriculum" className="transition-colors hover:text-accent">Curriculum</Link>
          <Link href="/map" className="transition-colors hover:text-accent">Knowledge Map</Link>
          <Link href="/training" className="transition-colors hover:text-accent">Training</Link>
          <Link href="/library" className="transition-colors hover:text-accent">Library</Link>
          <Link href="/references" className="transition-colors hover:text-accent">References</Link>
        </nav>
      </footer>
    </div>
  );
}
