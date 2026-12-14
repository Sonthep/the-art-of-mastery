"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";

function fmt(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return `${h > 0 ? `${h}:` : ""}${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/**
 * Timer for an active session. Elapsed time is derived from the server start time,
 * minus locally tracked pauses, and written into the `minutes` input of the
 * completion form so the recorded duration can still be corrected by hand.
 */
export function SessionTimer({ startedAt, sessionId, plannedMinutes }: { startedAt: string; sessionId: string; plannedMinutes?: number }) {
  const storageKey = `aom.pause.${sessionId}`;
  const [now, setNow] = useState(() => Date.now());
  const [paused, setPaused] = useState<{ total: number; since: number | null }>({ total: 0, since: null });

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) setPaused(JSON.parse(raw) as { total: number; since: number | null });
    } catch {
      /* ignore */
    }
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    const input = document.getElementById("minutes") as HTMLInputElement | null;
    const markTouched = () => {
      if (input) input.dataset.touched = "1";
    };
    input?.addEventListener("input", markTouched);
    return () => {
      window.clearInterval(t);
      input?.removeEventListener("input", markTouched);
    };
  }, [storageKey]);

  const pausedMs = paused.total + (paused.since ? now - paused.since : 0);
  const elapsed = (now - Date.parse(startedAt) - pausedMs) / 1000;

  useEffect(() => {
    const input = document.getElementById("minutes") as HTMLInputElement | null;
    if (input && !input.dataset.touched) input.value = String(Math.max(1, Math.round(elapsed / 60)));
  }, [elapsed]);

  function toggle() {
    const next = paused.since
      ? { total: paused.total + (Date.now() - paused.since), since: null }
      : { total: paused.total, since: Date.now() };
    setPaused(next);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  const target = plannedMinutes ? plannedMinutes * 60 : null;

  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <p className="font-mono text-6xl font-light tabular-nums tracking-tight text-text">{fmt(elapsed)}</p>
      {target ? (
        <p className="text-xs text-muted">
          เป้าหมาย {plannedMinutes} นาที · {elapsed >= target ? "ครบเวลาแล้ว" : `เหลือ ${fmt(target - elapsed)}`}
        </p>
      ) : null}
      <Button variant="secondary" onClick={toggle}>
        {paused.since ? (
          <>
            <Play /> ทำต่อ
          </>
        ) : (
          <>
            <Pause /> พัก
          </>
        )}
      </Button>
    </div>
  );
}
