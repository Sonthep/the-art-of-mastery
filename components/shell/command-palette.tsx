"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRight, Search } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { NAV_ITEMS } from "./nav";

interface Hit {
  ref: string;
  kind: string;
  title: string;
  titleTh: string;
  href: string;
  status?: string;
  snippet: string;
}

const KIND_LABEL: Record<string, string> = {
  lesson: "บทเรียน",
  topic: "หัวข้อ",
  module: "โมดูล",
  discipline: "ศาสตร์",
  concept: "คลังความรู้",
  path: "เส้นทาง",
  page: "หน้า",
};

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setQuery("");
      setHits([]);
      setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      setHits([]);
      return;
    }
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as { hits: Hit[] };
          setHits(data.hits);
          setActive(0);
        }
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 150);
    return () => {
      controller.abort();
      window.clearTimeout(t);
    };
  }, [query, open]);

  if (!open) return null;

  const pageHits: Hit[] = NAV_ITEMS.filter(
    (n) => !query.trim() || `${n.label} ${n.labelTh}`.toLowerCase().includes(query.trim().toLowerCase()),
  ).map((n) => ({ ref: `page:${n.href}`, kind: "page", title: n.label, titleTh: n.labelTh, href: n.href, snippet: "" }));

  const results = query.trim() ? [...hits, ...pageHits.slice(0, 3)] : pageHits;

  function go(hit: Hit | undefined) {
    if (!hit) return;
    onClose();
    router.push(hit.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results[active]) go(results[active]);
      else if (query.trim()) {
        onClose();
        router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    } else if (e.key === "Escape") {
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[11vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button type="button" aria-label="Close search" className="absolute inset-0 bg-black/65 backdrop-blur-xs" onClick={onClose} />
      <div className="surface-elevated relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="flex items-center gap-3 border-b border-border/80 px-4">
          <Search className="size-4 text-accent" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="ค้นหาบทเรียน แนวคิด หัวข้อ หรือหน้า…"
            className="h-13 flex-1 bg-transparent text-sm text-text placeholder:text-muted/75 focus:outline-none"
            aria-label="Search query"
          />
          {loading ? <span className="text-[11px] text-accent">กำลังค้นหา…</span> : null}
          <kbd className="rounded-md border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[55vh] overflow-y-auto p-2" role="listbox">
          {results.length === 0 && query.trim() && !loading ? (
            <li className="px-3 py-8 text-center text-xs text-muted">ไม่พบผลลัพธ์ — กด Enter เพื่อค้นหาแบบเต็ม</li>
          ) : null}
          {results.map((hit, i) => (
            <li key={hit.ref} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(hit)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                  i === active ? "bg-accent/12" : "hover:bg-elevated/60",
                )}
              >
                <span className="mt-0.5 inline-flex w-18 shrink-0 justify-center rounded-md border border-accent/25 bg-accent/10 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                  {KIND_LABEL[hit.kind] ?? hit.kind}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-text">
                    {hit.titleTh}
                    {hit.title !== hit.titleTh ? <span className="ml-2 text-xs font-normal text-muted">{hit.title}</span> : null}
                  </span>
                  {hit.snippet ? <span className="mt-0.5 line-clamp-1 block text-xs text-muted">{hit.snippet}</span> : null}
                </span>
                {hit.kind === "lesson" && hit.status !== "published" ? (
                  <span className="shrink-0 text-[10px] text-muted">วางแผน</span>
                ) : (
                  <ArrowRight className={cn("mt-1 size-3.5 shrink-0 transition-colors", i === active ? "text-accent" : "text-muted")} />
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex items-center justify-between border-t border-border/70 bg-elevated/35 px-4 py-2 text-[10.5px] text-muted">
          <span>↑↓ เลือก · Enter เปิด</span>
          <span>Ctrl+B ย่อแถบข้าง</span>
        </div>
      </div>
    </div>
  );
}
