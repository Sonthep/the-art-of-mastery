"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { rateCard } from "@/lib/actions/review";
import { previewIntervals } from "@/lib/domain/srs";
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
  { key: "again", label: "ลืม", en: "Again", hotkey: "1" },
  { key: "hard", label: "ยาก", en: "Hard", hotkey: "2" },
  { key: "good", label: "จำได้", en: "Good", hotkey: "3" },
  { key: "easy", label: "ง่าย", en: "Easy", hotkey: "4" },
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
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="font-serif text-xl text-text">ทบทวนครบแล้ว</p>
        {total > 0 ? (
          <p className="text-xs text-muted">
            {total} การ์ด · ลืม {counts.again ?? 0} · ยาก {counts.hard ?? 0} · จำได้ {counts.good ?? 0} · ง่าย {counts.easy ?? 0}
          </p>
        ) : null}
        <Button variant="secondary" onClick={() => router.refresh()}>
          รีเฟรช
        </Button>
      </div>
    );
  }

  const preview = previewIntervals(card, intervals);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 text-xs text-muted">
        <ProgressBar value={(index / cards.length) * 100} className="flex-1" />
        <span className="font-mono">
          {index + 1}/{cards.length}
        </span>
      </div>
      <div className="min-h-64 rounded-xl border border-border bg-surface p-6 sm:p-8">
        {card.source ? <p className="mb-3 text-[11px] text-accent">{card.source}</p> : null}
        <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed text-text">{card.prompt}</p>
        {revealed ? (
          <div className="mt-6 border-t border-border pt-6">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted">{card.answer || "— ไม่มีคำตอบที่บันทึกไว้ —"}</p>
          </div>
        ) : null}
      </div>
      {!revealed ? (
        <Button variant="primary" size="lg" onClick={() => setRevealed(true)}>
          เปิดดูคำตอบ <kbd className="ml-2 font-mono text-[10px] opacity-70">Space</kbd>
        </Button>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {RATINGS.map((r) => (
            <Button key={r.key} variant={r.key === "good" ? "primary" : "secondary"} size="lg" disabled={pending} onClick={() => rate(r.key)} className="h-auto flex-col gap-0.5 py-2.5">
              <span>
                {r.label} <span className="text-xs opacity-70">· {r.en}</span>
              </span>
              <span className="text-[11px] opacity-70">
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
