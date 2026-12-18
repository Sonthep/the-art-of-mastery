"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, LayoutDashboard, Maximize2, Minimize2 } from "lucide-react";
import { useShell } from "@/components/shell/app-shell";
import { PHILOSOPHICAL_QUOTES } from "@/lib/domain/quotes";
import { cn } from "@/lib/utils/cn";

/** Floating/inline control bar enabling Full-width Immersive Mode on Sanctuary while keeping Dashboard 1 click away. */
export function SanctuaryImmersiveBar() {
  const { focusMode, setFocusMode } = useShell();

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 transition-all duration-200",
        focusMode
          ? "fixed top-4 right-4 left-4 z-40 mx-auto max-w-6xl rounded-xl border border-accent/35 bg-bg/85 px-4 py-2.5 shadow-lg backdrop-blur-md"
          : "mb-4",
      )}
    >
      <div className="flex items-center gap-2.5">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
          Sanctuary · วิหารแห่งปัญญา
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFocusMode(!focusMode)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border/90 bg-surface/90 px-3 text-xs font-medium text-muted transition-colors hover:border-accent/50 hover:text-text cursor-pointer"
          aria-pressed={focusMode}
        >
          {focusMode ? <Minimize2 className="size-3.5 text-accent" /> : <Maximize2 className="size-3.5 text-accent" />}
          {focusMode ? "แสดงแถบนำทาง" : "โหมดเต็มหน้าจอ"}
        </button>
        <Link
          href="/dashboard"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-accent/40 bg-accent/12 px-3 text-xs font-medium text-accent-strong transition-colors hover:border-accent/70 hover:bg-accent/20"
        >
          <LayoutDashboard className="size-3.5" />
          กลับสู่แดชบอร์ด
        </Link>
      </div>
    </div>
  );
}

/** Subtle parallax hero artwork layer that respects prefers-reduced-motion. */
export function SanctuaryHeroBackdrop() {
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        if (!imgRef.current) return;
        const y = Math.min(window.scrollY, 640);
        imgRef.current.style.transform = `translate3d(0, ${Math.round(y * 0.12)}px, 0) scale(1.06)`;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <img
      ref={imgRef}
      src="/images/hero-sanctuary.jpg"
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full scale-[1.04] object-cover object-center opacity-75 transition-transform duration-150 will-change-transform"
    />
  );
}

/** Zen mountain quote banner with interactive cycling across verifiable philosophical quotes. */
export function PhilosophicalQuoteBanner({ initialIndex = 0 }: { initialIndex?: number }) {
  const [index, setIndex] = useState(initialIndex % PHILOSOPHICAL_QUOTES.length);
  const quote = PHILOSOPHICAL_QUOTES[index]!;

  const prev = () => setIndex((i) => (i - 1 + PHILOSOPHICAL_QUOTES.length) % PHILOSOPHICAL_QUOTES.length);
  const next = () => setIndex((i) => (i + 1) % PHILOSOPHICAL_QUOTES.length);

  return (
    <section
      aria-label="Philosophical Reflection"
      className="surface-elevated relative mt-16 overflow-hidden rounded-2xl border border-accent/28"
    >
      <img
        src="/images/quote-mountains.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="pointer-events-none absolute inset-0 size-full object-cover object-center"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(180deg, rgba(226,220,206,0.28) 0%, rgba(238,233,222,0.62) 50%, rgba(214,208,194,0.52) 100%)",
        }}
      />
      <div className="relative z-10 flex flex-col items-center px-6 py-14 text-center sm:px-12 sm:py-18">
        <p className="mb-3 text-[10.5px] font-semibold uppercase tracking-[0.26em] text-[#3a3c34]/85">
          Philosophical Reflection · ข้อใคร่ครวญ
        </p>
        <blockquote className="max-w-3xl font-serif text-2xl font-medium italic leading-relaxed text-[#141612] sm:text-4xl">
          “{quote.text}”
        </blockquote>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.26em] text-[#2c2e28]">
          — {quote.author} —
        </p>
        <p className="mt-2.5 max-w-2xl text-sm font-medium leading-relaxed text-[#22241f] sm:text-base">
          {quote.textTh}
        </p>
        <p className="mt-1.5 text-[11px] text-[#3a3c34]/85">
          {quote.authorTh} · {quote.source}
        </p>

        {/* Subtle quote switcher */}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={prev}
            aria-label="Previous quote"
            className="flex size-8 items-center justify-center rounded-full border border-[#2c2e28]/25 bg-[#f6f2e9]/65 text-[#22241f] transition-colors hover:border-[#2c2e28]/50 hover:bg-[#f6f2e9]/90 cursor-pointer"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Select quote">
            {PHILOSOPHICAL_QUOTES.map((q, idx) => (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={idx === index}
                aria-label={`Quote by ${q.author}`}
                onClick={() => setIndex(idx)}
                className={cn(
                  "h-1.5 rounded-full transition-all cursor-pointer",
                  idx === index ? "w-5 bg-[#22241f]" : "w-1.5 bg-[#22241f]/35 hover:bg-[#22241f]/60",
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={next}
            aria-label="Next quote"
            className="flex size-8 items-center justify-center rounded-full border border-[#2c2e28]/25 bg-[#f6f2e9]/65 text-[#22241f] transition-colors hover:border-[#2c2e28]/50 hover:bg-[#f6f2e9]/90 cursor-pointer"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
