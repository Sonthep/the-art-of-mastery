"use client";

import { useState, useTransition } from "react";
import { Bookmark } from "lucide-react";
import { toggleBookmark } from "@/lib/actions/lessons";
import { Button } from "@/components/ui/button";

export function BookmarkToggle({ targetType, targetId, initial }: { targetType: string; targetId: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={pending}
      aria-pressed={on}
      onClick={() =>
        start(async () => {
          setOn(await toggleBookmark(targetType, targetId));
        })
      }
    >
      <Bookmark className={on ? "fill-accent text-accent" : ""} /> {on ? "บุ๊กมาร์กแล้ว" : "บุ๊กมาร์ก"}
    </Button>
  );
}
