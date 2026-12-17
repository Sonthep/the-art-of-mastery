"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, RotateCcw } from "lucide-react";
import { rateCard } from "@/lib/actions/review";
import { previewIntervals } from "@/lib/domain/srs";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/misc";

interface Card {
  id: string;
  prompt: string;
  answer: string | null;
  stepIndex: number;
  intervalDays: number;
  reviewCount: number;
  lapses: number;
  source: string | null;
}

const RATINGS = [
  { key: "again", label: "ลืม", en: "Again", hotkey: "1", tone: "border-danger/35 hover:border-danger/70 hover:bg-danger/10 text-danger" },
  { key: "hard", label: "ยาก", en: "Hard", hotkey: "2", tone: "border-warning/35 hover:border-warning/70 hover:bg-warning/10 text-warning" },
  { key: "good", label: "จำได้", en: "Good", hotkey: "3", tone: "" },
  { key: "easy", label: "ง่าย", en: "Easy", hotkey: "4", tone: "border-success/35 hover:border-success/70 hover:bg-success/10 text-success" },
] as const;

function days(n: number) {
  return n === 1 ? "1 วัน" : n < 30 ? `${n} วัน` : n < 365 ? `${Math.round(n / 30)} เดือน` : `${(n / 365).toFixed(1)} ปี`;
}

export function ReviewSession({ cards, intervals }: { cards: Card[]; intervals: number[] }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [pending, start] = useTransition();
  const [counts, setCounts] = useState<Record<string, number>>({});
  const card = cards[index];

  function rate(rating: (typeof RATINGS)[number]["key"]) {
    if (!card || pending) return;
    start(async () => {
      await rateCard(card.id, rating);
      setCounts((c) => ({ ...c, [rating]: (c[rating] ?? 0) + 1 }));
      setRevealed(false);
      setIndex((i) => i + 1);
    });
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        const r = RATINGS.find((x) => x.hotkey === e.key);
        if (r) rate(r.key);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card) {
    const total = Object.values(counts).reduce((s, n) => s + n, 0);
    return (
      <div className="surface-card flex flex-col items-center gap-4 rounded-2xl border border-border/90 bg-surface/95 px-6 py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl border border-success/35 bg-success/10 text-success">
          <CheckCircle2 className="size-6" />
        </span>
        <div>
          <p className="font-serif text-2xl font-semibold text-text">ทบทวนครบแล้ว</p>
          {total > 0 ? (
            <p className="mt-1.5 text-xs text-muted">
              {total} การ์ด · ลืม {counts.again ?? 0} · ยาก {counts.hard ?? 0} · จำได้ {counts.good ?? 0} · ง่าย {counts.easy ?? 0}
            </p>
          ) : null}
        </div>
        <Button variant="secondary" onClick={() => router.refresh()}>
          <RotateCcw className="size-4" /> รีเฟรช
        </Button>
      </div>
    );
  }

  const preview = previewIntervals(card, intervals);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 text-xs text-muted">
        <ProgressBar value={(index / cards.length) * 100} className="flex-1" />
        <span className="rounded-md bg-elevated/80 px-2 py-0.5 font-mono tabular-nums text-text">
          {index + 1}/{cards.length}
        </span>
      </div>
      <div className="surface-elevated min-h-72 rounded-2xl border border-border/90 bg-surface p-6 sm:p-9">
        {card.source ? (
          <p className="mb-4 inline-flex rounded-full border border-accent/30 bg-accent/10 px-3 py-0.5 text-[11px] font-medium text-accent">
            {card.source}
          </p>
        ) : null}
        <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed text-text sm:text-2xl">{card.prompt}</p>
        {revealed ? (
          <div className="mt-7 rounded-xl border border-accent/25 bg-accent/5 p-5">
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-accent">คำตอบ · Answer</p>
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-text/90">
              {card.answer || "— ไม่มีคำตอบที่บันทึกไว้ —"}
            </p>
          </div>
        ) : null}
      </div>
      {!revealed ? (
        <Button variant="primary" size="lg" onClick={() => setRevealed(true)} className="h-12">
          <Eye className="size-4" /> เปิดดูคำตอบ <kbd className="ml-2 rounded bg-black/15 px-1.5 py-0.5 font-mono text-[10px]">Space</kbd>
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {RATINGS.map((r) => (
            <Button
              key={r.key}
              variant={r.key === "good" ? "primary" : "secondary"}
              size="lg"
              disabled={pending}
              onClick={() => rate(r.key)}
              className={cn("h-auto flex-col gap-1 rounded-xl py-3", r.tone)}
            >
              <span className="text-sm font-semibold">
                {r.label} <span className="text-xs font-normal opacity-75">· {r.en}</span>
              </span>
              <span className="font-mono text-[11px] opacity-80">
                {days(preview[r.key])} · [{r.hotkey}]
              </span>
            </Button>
          ))}
        </div>
      )}
      <p className="text-center text-[11px] text-muted">
        พยายามนึกคำตอบให้ได้ก่อนเปิด — การดึงความจำคือการฝึก ไม่ใช่การอ่านซ้ำ · รอบการทบทวน: {intervals.join(", ")} วัน
      </p>
    </div>
  );
}
