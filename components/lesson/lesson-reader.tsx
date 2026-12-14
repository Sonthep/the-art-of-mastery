"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bookmark, Highlighter, ListTree, Maximize2, Minimize2, Minus, Plus, Trash2, UnfoldHorizontal } from "lucide-react";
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
        if (h.getBoundingClientRect().top < 120) current = h.id;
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

  const tocList = (
    <ul className="flex flex-col gap-0.5 text-xs">
      {toc
        .filter((t) => t.depth === 2)
        .map((t) => (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              onClick={() => setTocOpen(false)}
              className={cn(
                "block rounded px-2 py-1 leading-snug transition-colors",
                activeId === t.id ? "bg-elevated text-accent" : "text-muted hover:text-text",
              )}
            >
              {t.text}
            </a>
          </li>
        ))}
    </ul>
  );

  return (
    <div className="relative">
      <div className="fixed inset-x-0 top-0 z-40 h-0.5 bg-transparent" aria-hidden>
        <div className="h-full bg-accent transition-[width]" style={{ width: `${percent}%` }} />
      </div>

      <div className="no-print sticky top-14 z-20 -mx-4 mb-6 flex items-center gap-1 border-b border-border bg-bg/90 px-4 py-2 backdrop-blur sm:mx-0 sm:rounded-lg sm:border sm:px-2" style={focusMode ? { top: 0 } : undefined}>
        <button type="button" onClick={() => setTocOpen((o) => !o)} className="rounded p-2 text-muted hover:bg-elevated hover:text-text xl:hidden" aria-label="สารบัญ">
          <ListTree className="size-4" />
        </button>
        <button type="button" onClick={() => changeFont(-1)} className="rounded p-2 text-muted hover:bg-elevated hover:text-text" aria-label="ลดขนาดตัวอักษร">
          <Minus className="size-4" />
        </button>
        <span className="w-8 text-center font-mono text-[11px] text-muted">{fontSize}</span>
        <button type="button" onClick={() => changeFont(1)} className="rounded p-2 text-muted hover:bg-elevated hover:text-text" aria-label="เพิ่มขนาดตัวอักษร">
          <Plus className="size-4" />
        </button>
        <button type="button" onClick={cycleWidth} className="rounded p-2 text-muted hover:bg-elevated hover:text-text" aria-label="ความกว้างการอ่าน" title={`ความกว้าง: ${width}`}>
          <UnfoldHorizontal className="size-4" />
        </button>
        <button
          type="button"
          onClick={() => setFocusMode(!focusMode)}
          className="rounded p-2 text-muted hover:bg-elevated hover:text-text"
          aria-label="โหมดโฟกัส"
          title="โหมดโฟกัส"
        >
          {focusMode ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <span className="flex-1" />
        <button
          type="button"
          onClick={saveHighlight}
          disabled={selection.length < 2}
          className="flex items-center gap-1.5 rounded px-2 py-1.5 text-xs text-muted hover:bg-elevated hover:text-text disabled:opacity-40"
          title="เลือกข้อความในบทเรียนแล้วกดเพื่อไฮไลต์"
        >
          <Highlighter className="size-4" /> ไฮไลต์
        </button>
        <button
          type="button"
          onClick={onBookmark}
          className={cn("rounded p-2 hover:bg-elevated", bookmarked ? "text-accent" : "text-muted hover:text-text")}
          aria-pressed={bookmarked}
          aria-label="บุ๊กมาร์ก"
        >
          <Bookmark className={cn("size-4", bookmarked && "fill-accent")} />
        </button>
        <span className="ml-1 w-10 text-right font-mono text-[11px] text-muted">{Math.round(percent)}%</span>
      </div>

      {tocOpen ? (
        <div className="no-print mb-6 rounded-lg border border-border bg-surface p-3 xl:hidden">{tocList}</div>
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
          <aside className="no-print sticky top-32 hidden max-h-[calc(100dvh-10rem)] w-60 shrink-0 self-start overflow-y-auto xl:block">
            <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">สารบัญ</p>
            {tocList}
            {highlights.length > 0 ? (
              <div className="mt-6">
                <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">ไฮไลต์ ({highlights.length})</p>
                <ul className="flex flex-col gap-1">
                  {highlights.map((h) => (
                    <li key={h.id} className="group flex items-start gap-1 rounded px-2 py-1 text-[11px] text-muted hover:bg-elevated">
                      <span className="line-clamp-2 flex-1 border-l border-accent pl-2">{h.text}</span>
                      <button type="button" onClick={() => removeHighlight(h.id)} aria-label="ลบไฮไลต์" className="opacity-0 group-hover:opacity-100">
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
