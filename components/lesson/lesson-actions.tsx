"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Layers, RotateCcw } from "lucide-react";
import { addRecallCards, setLessonCompleted } from "@/lib/actions/lessons";
import { Button } from "@/components/ui/button";

export function CompleteButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [pending, start] = useTransition();
  return completed ? (
    <Button variant="outline" disabled={pending} onClick={() => start(() => setLessonCompleted(lessonId, false))}>
      <RotateCcw /> เปิดบทเรียนอีกครั้ง
    </Button>
  ) : (
    <Button variant="primary" disabled={pending} onClick={() => start(() => setLessonCompleted(lessonId, true))}>
      <CheckCircle2 /> ทำเครื่องหมายว่าเรียนจบ
    </Button>
  );
}

export function AddRecallButton({ lessonId, existing, total }: { lessonId: string; existing: number; total: number }) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  if (total === 0) return null;
  const allAdded = existing >= total;
  return (
    <div className="flex items-center gap-3">
      <Button
        variant="secondary"
        size="sm"
        disabled={pending || allAdded}
        onClick={() =>
          start(async () => {
            const n = await addRecallCards(lessonId);
            setMessage(n > 0 ? `เพิ่ม ${n} การ์ดเข้าระบบทบทวนแล้ว` : "การ์ดทั้งหมดอยู่ในระบบแล้ว");
          })
        }
      >
        <Layers /> {allAdded ? "อยู่ในระบบทบทวนแล้ว" : `เพิ่ม ${total - existing} คำถามเข้าระบบทบทวน`}
      </Button>
      {message ? <span className="text-xs text-muted">{message}</span> : null}
    </div>
  );
}
