"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Bookmark, Highlighter, ListTree, Maximize2, Minimize2, Minus, Plus, Trash2, UnfoldHorizontal } from "lucide-react";
import { addHighlight, deleteHighlight, recordLessonProgress, toggleBookmark } from "@/lib/actions/lessons";
import { setReadingPreferences } from "@/lib/actions/preferences";
import { cn } from "@/lib/utils/cn";
import { useShell } from "@/components/shell/app-shell";

interface Highlight {
  id: string;
  text: string;
  note: string | null;
}

const WIDTHS = { narrow: "max-w-[38rem]", medium: "max-w-[46rem]", wide: "max-w-[58rem]" } as const;
const WIDTH_LABELS: Record<Width, string> = { narrow: "แคบ", medium: "กลาง", wide: "กว้าง" };
type Width = keyof typeof WIDTHS;

function unwrapHighlights(root: HTMLElement) {
  root.querySelectorAll("mark.user-highlight").forEach((m) => {
    const parent = m.parentNode;
    if (!parent) return;
    while (m.firstChild) parent.insertBefore(m.firstChild, m);
    parent.removeChild(m);
    parent.normalize();
  });
}

/** Wraps the first occurrence of each highlight that lies within a single text node. */
function paintHighlights(root: HTMLElement, highlights: Highlight[]) {
  unwrapHighlights(root);
  for (const h of highlights) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue ?? "";
      const idx = text.indexOf(h.text);
      if (idx === -1) continue;
      if ((node.parentElement?.closest(".katex") ?? null) !== null) continue;
      const range = document.createRange();
      range.setStart(node, idx);
      range.setEnd(node, idx + h.text.length);
      const mark = document.createElement("mark");
      mark.className = "user-highlight";
      mark.dataset.highlightId = h.id;
      if (h.note) mark.title = h.note;
      range.surroundContents(mark);
      break;
    }
  }
}

export function LessonReader({
  lessonId,
  html,
  toc,
  initialFontSize,
  initialWidth,
  initialBookmarked,
  initialHighlights,
}: {
  lessonId: string;
  html: string;
  toc: { id: string; text: string; depth: number }[];
  initialFontSize: number;
  initialWidth: Width;
  initialBookmarked: boolean;
  initialHighlights: Highlight[];
}) {
  const { focusMode, setFocusMode } = useShell();
  const articleRef = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(initialFontSize);
  const [width, setWidth] = useState<Width>(initialWidth);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [highlights, setHighlights] = useState(initialHighlights);
  const [selection, setSelection] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [percent, setPercent] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);

  /* ---- reading preferences (persisted, debounced) ---- */
  const prefsTimer = useRef<number | undefined>(undefined);
  const savePrefs = useCallback((fs: number, w: Width) => {
    window.clearTimeout(prefsTimer.current);
    prefsTimer.current = window.setTimeout(() => void setReadingPreferences({ fontSize: fs, width: w }), 600);
  }, []);
  const changeFont = (delta: number) => {
    const next = Math.min(26, Math.max(14, fontSize + delta));
    setFontSize(next);
    savePrefs(next, width);
  };
  const cycleWidth = () => {
    const order: Width[] = ["narrow", "medium", "wide"];
    const next = order[(order.indexOf(width) + 1) % order.length]!;
    setWidth(next);
    savePrefs(fontSize, next);
  };

  /* ---- progress + time tracking ---- */
  const maxPercent = useRef(0);
  const sentPercent = useRef(0);
  const lastActivity = useRef(Date.now());
  const pendingSeconds = useRef(0);

  const flush = useCallback(() => {
    const secs = Math.min(300, Math.round(pendingSeconds.current));
    const pct = Math.round(maxPercent.current);
    if (secs === 0 && pct <= sentPercent.current) return;
    pendingSeconds.current = 0;
    sentPercent.current = pct;
    void recordLessonProgress({ lessonId, percent: pct, secondsDelta: secs });
  }, [lessonId]);

  useEffect(() => {
    const onScroll = () => {
      lastActivity.current = Date.now();
      const el = articleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const read = Math.min(Math.max(-rect.top + window.innerHeight * 0.4, 0), Math.max(total, 1));
      const pct = total <= 0 ? 100 : (read / total) * 100;
      maxPercent.current = Math.max(maxPercent.current, Math.min(100, pct));
      setPercent(Math.min(100, pct));

      const headings = el.querySelectorAll<HTMLElement>("h2[id], h3[id]");
      let current: string | null = null;
      headings.forEach((h) => {
        if (h.getBoundingClientRect().top < 140) current = h.id;
      });
      setActiveId(current);
    };
    const onActivity = () => (lastActivity.current = Date.now());
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastActivity.current < 90_000) pendingSeconds.current += 5;
      if (pendingSeconds.current >= 30 || maxPercent.current - sentPercent.current >= 10) flush();
    }, 5000);
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onActivity);
    window.addEventListener("pointermove", onActivity, { passive: true });
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(tick);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onActivity);
      window.removeEventListener("pointermove", onActivity);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  /* ---- highlights ---- */
  useEffect(() => {
    if (articleRef.current) paintHighlights(articleRef.current, highlights);
  }, [highlights, html]);

  useEffect(() => {
    const onSel = () => {
      const sel = window.getSelection();
      const el = articleRef.current;
      if (!sel || sel.isCollapsed || !el || !sel.anchorNode || !el.contains(sel.anchorNode)) {
        setSelection("");
        return;
      }
      setSelection(sel.toString().trim().slice(0, 1000));
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, []);

  async function saveHighlight() {
    if (selection.length < 2) return;
    const note = window.prompt("โน้ตสำหรับไฮไลต์นี้ (ไม่บังคับ)") ?? undefined;
    const created = await addHighlight({ lessonId, text: selection, note: note || undefined });
    setHighlights((h) => [...h, created]);
    window.getSelection()?.removeAllRanges();
    setSelection("");
  }

  async function removeHighlight(id: string) {
    setHighlights((h) => h.filter((x) => x.id !== id));
    await deleteHighlight(id);
  }

  async function onBookmark() {
    setBookmarked((b) => !b);
    const now = await toggleBookmark("lesson", lessonId);
    setBookmarked(now);
  }

  const sections = toc.filter((t) => t.depth === 2);
  const canHighlight = selection.length >= 2;

  const tocList = (
    <ul className="relative flex flex-col gap-0.5 border-l border-border/75 pl-2.5 text-xs">
      {sections.map((t) => {
        const isCurrent = activeId === t.id;
        return (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              onClick={() => setTocOpen(false)}
              className={cn(
                "relative block rounded-md px-2 py-1.5 leading-snug transition-colors",
                isCurrent ? "bg-accent/12 font-medium text-accent" : "text-muted hover:bg-elevated/60 hover:text-text",
              )}
            >
              {isCurrent ? (
                <span className="absolute top-2 -left-[13px] size-1.5 rounded-full bg-accent ring-3 ring-bg" aria-hidden />
              ) : null}
              {t.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="relative">
      <div className="fixed inset-x-0 top-0 z-40 h-0.5 bg-transparent" aria-hidden>
        <div
          className="h-full bg-gradient-to-r from-accent to-accent-strong transition-[width] duration-150"
          style={{ width: `${percent}%` }}
        />
      </div>

      <div
        className="no-print surface-card sticky top-15 z-20 -mx-4 mb-8 flex flex-wrap items-center gap-1 border-y border-border/85 bg-surface/90 px-3 py-2 backdrop-blur-md sm:mx-auto sm:max-w-4xl sm:rounded-2xl sm:border sm:px-3"
        style={focusMode ? { top: 12 } : undefined}
      >
        <button
          type="button"
          onClick={() => setTocOpen((o) => !o)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors xl:hidden",
            tocOpen ? "bg-accent/15 text-accent" : "text-muted hover:bg-elevated hover:text-text",
          )}
          aria-label="สารบัญ"
        >
          <ListTree className="size-4" />
          <span className="hidden sm:inline">สารบัญ</span>
        </button>

        <div className="flex items-center rounded-lg border border-border/75 bg-bg/60 p-0.5">
          <button
            type="button"
            onClick={() => changeFont(-1)}
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-elevated hover:text-text"
            aria-label="ลดขนาดตัวอักษร"
            title="ลดขนาดตัวอักษร"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="w-8 text-center font-mono text-[11px] tabular-nums text-text">{fontSize}</span>
          <button
            type="button"
            onClick={() => changeFont(1)}
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-elevated hover:text-text"
            aria-label="เพิ่มขนาดตัวอักษร"
            title="เพิ่มขนาดตัวอักษร"
          >
            <Plus className="size-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={cycleWidth}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted transition-colors hover:bg-elevated hover:text-text"
          aria-label={`ความกว้างการอ่าน: ${WIDTH_LABELS[width]}`}
          title={`ความกว้าง: ${WIDTH_LABELS[width]}`}
        >
          <UnfoldHorizontal className="size-4" />
          <span className="hidden sm:inline">{WIDTH_LABELS[width]}</span>
        </button>

        <button
          type="button"
          onClick={() => setFocusMode(!focusMode)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition-colors",
            focusMode ? "bg-accent/15 text-accent" : "text-muted hover:bg-elevated hover:text-text",
          )}
          aria-label="โหมดโฟกัส"
          title="โหมดโฟกัส"
        >
          {focusMode ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          <span className="hidden md:inline">{focusMode ? "ออกโฟกัส" : "โฟกัส"}</span>
        </button>

        <span className="flex-1" />

        <button
          type="button"
          onClick={saveHighlight}
          disabled={!canHighlight}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all disabled:opacity-40",
            canHighlight
              ? "bg-accent text-accent-ink shadow-xs hover:bg-accent-strong"
              : "text-muted hover:bg-elevated hover:text-text",
          )}
          title="เลือกข้อความในบทเรียนแล้วกดเพื่อไฮไลต์"
        >
          <Highlighter className="size-3.5" /> ไฮไลต์
        </button>

        <button
          type="button"
          onClick={onBookmark}
          className={cn(
            "rounded-lg p-2 transition-colors hover:bg-elevated",
            bookmarked ? "bg-accent/10 text-accent" : "text-muted hover:text-text",
          )}
          aria-pressed={bookmarked}
          aria-label="บุ๊กมาร์ก"
          title={bookmarked ? "เอาออกจากบุ๊กมาร์ก" : "บุ๊กมาร์กบทเรียนนี้"}
        >
          <Bookmark className={cn("size-4", bookmarked && "fill-accent")} />
        </button>

        <span className="ml-0.5 rounded-lg bg-elevated/80 px-2 py-1 font-mono text-[11px] tabular-nums text-accent">
          {Math.round(percent)}%
        </span>
      </div>

      {tocOpen ? (
        <div className="no-print surface-card mb-6 max-h-80 overflow-y-auto rounded-2xl border border-border bg-surface p-4 xl:hidden">
          <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">สารบัญ ({sections.length} หัวข้อ)</p>
          {tocList}
        </div>
      ) : null}

      <div className="flex gap-10">
        <div className={cn("mx-auto w-full min-w-0", WIDTHS[width])}>
          <div
            ref={articleRef}
            className="lesson-prose"
            style={{ ["--reader-size" as string]: `${fontSize}px` }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
        {!focusMode ? (
          <aside className="no-print sticky top-32 hidden max-h-[calc(100dvh-9.5rem)] w-64 shrink-0 self-start overflow-y-auto pr-1 xl:block">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">สารบัญ</p>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10.5px] text-muted transition-colors hover:bg-elevated hover:text-text"
                title="กลับขึ้นบนสุด"
              >
                <ArrowUp className="size-3" /> บนสุด
              </button>
            </div>
            {tocList}
            {highlights.length > 0 ? (
              <div className="mt-6 border-t border-border/70 pt-4">
                <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">ไฮไลต์ ({highlights.length})</p>
                <ul className="flex flex-col gap-1.5">
                  {highlights.map((h) => (
                    <li
                      key={h.id}
                      className="group flex items-start gap-1.5 rounded-lg border border-border/60 bg-surface/70 px-2.5 py-2 text-[11px] text-muted hover:border-accent/35"
                    >
                      <span className="line-clamp-2 flex-1 border-l-2 border-accent pl-2 text-text/90">{h.text}</span>
                      <button
                        type="button"
                        onClick={() => removeHighlight(h.id)}
                        aria-label="ลบไฮไลต์"
                        className="rounded p-0.5 text-muted opacity-0 transition-opacity hover:text-danger group-hover:opacity-100"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
