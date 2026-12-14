"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="font-serif text-2xl text-text">เกิดข้อผิดพลาด</p>
      <p className="mt-3 text-sm text-muted">
        ข้อมูลที่ส่งอาจไม่ถูกต้องตามเงื่อนไข (เช่น ช่องที่จำเป็น หรือการประเมินระดับ 3 ขึ้นไปที่ยังไม่มีหลักฐาน) หรือระบบขัดข้องชั่วคราว
      </p>
      {error.digest ? <p className="mt-2 font-mono text-[11px] text-muted">ref: {error.digest}</p> : null}
      <div className="mt-6 flex gap-2">
        <Button variant="secondary" onClick={() => reset()}>
          ลองอีกครั้ง
        </Button>
        <Button variant="ghost" onClick={() => window.history.back()}>
          ย้อนกลับ
        </Button>
      </div>
    </div>
  );
}
