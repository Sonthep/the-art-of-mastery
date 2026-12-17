import Link from "next/link";
import { cn } from "@/lib/utils/cn";

/** Sacred geometry hexagram-in-circle emblem matching the classical dark-academia identity. */
export function MasteryEmblem({ className, showRays = false }: { className?: string; showRays?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" className={cn("text-accent", className)} aria-hidden="true">
      {showRays ? (
        <g stroke="currentColor" strokeOpacity="0.28" strokeWidth="0.75" strokeDasharray="2.5 3">
          <line x1="60" y1="2" x2="60" y2="118" />
          <line x1="2" y1="60" x2="118" y2="60" />
          <line x1="16" y1="16" x2="104" y2="104" />
          <line x1="104" y1="16" x2="16" y2="104" />
        </g>
      ) : null}
      <circle cx="60" cy="60" r="46" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="60" cy="60" r="39" stroke="currentColor" strokeOpacity="0.24" strokeWidth="0.8" />
      {/* Upward triangle */}
      <polygon points="60,14 99.8,83 20.2,83" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.25" />
      {/* Downward triangle */}
      <polygon points="60,106 20.2,37 99.8,37" stroke="currentColor" strokeOpacity="0.85" strokeWidth="1.25" />
      {/* Inner hexagon */}
      <polygon
        points="60,37 79.9,48.5 79.9,71.5 60,83 40.1,71.5 40.1,48.5"
        stroke="currentColor"
        strokeOpacity="0.4"
        strokeWidth="0.85"
      />
      <circle cx="60" cy="60" r="4.2" fill="currentColor" />
      <circle cx="60" cy="60" r="9" stroke="currentColor" strokeOpacity="0.45" strokeWidth="0.8" />
    </svg>
  );
}

/** Fine-line classical circular emblems for The Three Pillars. */
export function PillarEmblem({ kind, className }: { kind: "self-knowledge" | "discipline" | "transcendence"; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={cn("size-14 shrink-0 text-accent", className)} aria-hidden="true">
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1" />
      <circle cx="32" cy="32" r="25.5" stroke="currentColor" strokeOpacity="0.18" strokeWidth="0.75" />
      {kind === "self-knowledge" ? (
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Classical profile & laurel */}
          <path d="M26 48v-5.5c-4.5-2-7-6.5-7-12 0-7.5 5.6-13.5 13-13.5 5.2 0 9.6 3.1 11.4 7.7l2.1 4.8-2.4 1.2c.2 2.4-.5 4.8-2.1 6.5l-1.5 1.5V48" />
          <path d="M22 25c2.5-2.5 6.5-3.2 10.5-1.5" strokeOpacity="0.75" />
          <path d="M21 30c3-1.5 6.5-1.4 9.5.5" strokeOpacity="0.75" />
          <path d="M23 35c2.2-.8 4.8-.6 7 .8" strokeOpacity="0.6" />
          <circle cx="36" cy="27.5" r="1.2" fill="currentColor" stroke="none" />
        </g>
      ) : kind === "discipline" ? (
        <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          {/* Classical hourglass */}
          <path d="M21 17h22" />
          <path d="M21 47h22" />
          <path d="M24 17v5c0 4.5 3.6 7.8 8 10-4.4 2.2-8 5.5-8 10v5" />
          <path d="M40 17v5c0 4.5-3.6 7.8-8 10 4.4 2.2 8 5.5 8 10v5" />
          <path d="M27.5 23h9l-4.5 5.5-4.5-5.5Z" fill="currentColor" fillOpacity="0.22" stroke="none" />
          <path d="M26.5 44h11l-5.5-6.5-5.5 6.5Z" fill="currentColor" fillOpacity="0.32" stroke="none" />
          <line x1="32" y1="32" x2="32" y2="39" strokeDasharray="1.5 2" />
        </g>
      ) : (
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          {/* Rising sun over mountain peak */}
          <path d="M16 44l12-14 6 6.5 4.5-5 10 12.5H16Z" fill="currentColor" fillOpacity="0.14" />
          <circle cx="32" cy="24" r="4.5" fill="currentColor" fillOpacity="0.28" />
          <line x1="32" y1="13" x2="32" y2="16.5" />
          <line x1="22" y1="17" x2="24.5" y2="19.5" />
          <line x1="42" y1="17" x2="39.5" y2="19.5" />
          <line x1="18.5" y1="25" x2="22" y2="25" />
          <line x1="45.5" y1="25" x2="42" y2="25" />
        </g>
      )}
    </svg>
  );
}

/** Delicate olive-branch corner accent for editorial cards. */
export function LaurelCorner({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 56" fill="none" className={cn("pointer-events-none text-accent/22", className)} aria-hidden="true">
      <path d="M12 50C32 45 55 32 76 10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M28 44c-3-6-1-12 5-14 2 6 0 11-5 14Z" fill="currentColor" />
      <path d="M44 35c-2-7 1-13 7-15 2 6-1 12-7 15Z" fill="currentColor" />
      <path d="M60 23c-1-6 2-12 8-13 1 6-2 11-8 13Z" fill="currentColor" />
      <path d="M37 42c6 3 12 2 15-3-6-2-11-1-15 3Z" fill="currentColor" />
      <path d="M53 31c6 2 12 1 15-4-6-2-11-1-15 4Z" fill="currentColor" />
    </svg>
  );
}

/** Fine-line pathway icon for curated learning paths. */
export function PathwayIcon({ index, className }: { index: number; className?: string }) {
  const variant = index % 3;
  return (
    <svg viewBox="0 0 36 36" fill="none" className={cn("size-8 shrink-0 text-accent", className)} aria-hidden="true">
      {variant === 0 ? (
        /* Stacked balanced stones */
        <g stroke="currentColor" strokeWidth="1.35">
          <ellipse cx="18" cy="27" rx="11" ry="3.2" />
          <ellipse cx="18" cy="21" rx="8.2" ry="2.7" />
          <ellipse cx="18" cy="15.5" rx="5.6" ry="2.2" />
          <ellipse cx="18" cy="10.8" rx="3.2" ry="1.6" />
        </g>
      ) : variant === 1 ? (
        /* Mindful lotus */
        <g stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
          <path d="M18 9c3 4 4.2 8.5 0 14.5-4.2-6-3-10.5 0-14.5Z" />
          <path d="M18 23.5c-5-1.5-8.5-5.5-9.5-10.5 4.5.8 7.6 3.7 9.5 10.5Z" />
          <path d="M18 23.5c5-1.5 8.5-5.5 9.5-10.5-4.5.8-7.6 3.7-9.5 10.5Z" />
          <path d="M8 25.5c3.5 1.8 6.8 2 10 1 3.2 1 6.5.8 10-1" strokeLinecap="round" />
        </g>
      ) : (
        /* Mastery mountain peak */
        <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 27l9.5-15 5 7.5 3.8-5.5L31 27H5Z" />
          <path d="M11.6 16.5l2.9 2.3 2.5-2" />
        </g>
      )}
    </svg>
  );
}

const MAP_NODES = [
  { label: "ความคิด", sub: "Mind", href: "/curriculum/thinking", pos: "top-0 left-1/2 -translate-x-1/2" },
  { label: "ปัญญา", sub: "Philosophy", href: "/curriculum/wisdom", pos: "top-[24%] left-0" },
  { label: "การฝึกฝน", sub: "Practice", href: "/training", pos: "top-[24%] right-0" },
  { label: "อุปนิสัย", sub: "Character", href: "/curriculum/self-mastery", pos: "bottom-[24%] left-0" },
  { label: "ทักษะ", sub: "Skills", href: "/curriculum/expression", pos: "bottom-[24%] right-0" },
  { label: "กลยุทธ์", sub: "Purpose", href: "/curriculum/strategy", pos: "bottom-0 left-1/2 -translate-x-1/2" },
] as const;

/** Interactive sacred-geometry Knowledge Map centerpiece linking directly into disciplines. */
export function KnowledgeMapDiagram() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[330px] select-none">
      <svg viewBox="0 0 320 320" fill="none" className="absolute inset-0 size-full text-accent" aria-hidden="true">
        {/* Outer dashed orbit */}
        <circle cx="160" cy="160" r="118" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="160" cy="160" r="88" stroke="currentColor" strokeOpacity="0.14" strokeWidth="0.9" />
        {/* Hexagon & star web connecting 6 nodes */}
        <polygon
          points="160,42 262,101 262,219 160,278 58,219 58,101"
          stroke="currentColor"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <polygon points="160,42 262,219 58,219" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" />
        <polygon points="160,278 58,101 262,101" stroke="currentColor" strokeOpacity="0.22" strokeWidth="0.9" />
        {/* Spokes to center */}
        <g stroke="currentColor" strokeOpacity="0.25" strokeWidth="0.9">
          <line x1="160" y1="42" x2="160" y2="278" />
          <line x1="58" y1="101" x2="262" y2="219" />
          <line x1="262" y1="101" x2="58" y2="219" />
        </g>
        {/* Golden vertex dots */}
        {[
          [160, 42],
          [262, 101],
          [262, 219],
          [160, 278],
          [58, 219],
          [58, 101],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="3.5" fill="currentColor" fillOpacity="0.85" />
        ))}
      </svg>

      {/* Center medallion */}
      <Link
        href="/map"
        className="group absolute top-1/2 left-1/2 flex size-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-accent/65 bg-bg/95 text-center shadow-[0_0_32px_rgba(200,176,122,0.18)] transition-all hover:scale-105 hover:border-accent"
      >
        <span className="font-serif text-[11px] font-semibold tracking-[0.14em] text-accent-strong">SELF-</span>
        <span className="font-serif text-[11px] font-semibold tracking-[0.14em] text-accent-strong">MASTERY</span>
        <span className="mt-0.5 text-[9.5px] text-muted group-hover:text-text">แผนที่ความรู้</span>
      </Link>

      {/* 6 outer interactive domain pills */}
      {MAP_NODES.map((node) => (
        <Link
          key={node.href}
          href={node.href}
          className={cn(
            "absolute rounded-full border border-accent/35 bg-surface/95 px-3 py-1.5 text-center shadow-sm backdrop-blur-xs transition-all hover:border-accent hover:bg-elevated",
            node.pos,
          )}
        >
          <span className="block font-serif text-xs font-medium leading-tight text-text">{node.label}</span>
          <span className="block text-[9.5px] tracking-wide text-muted">{node.sub}</span>
        </Link>
      ))}
    </div>
  );
}
