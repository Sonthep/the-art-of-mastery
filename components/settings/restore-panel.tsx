"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/misc";

/** Must match BACKUP_TABLES insert order (parents before children). */
const TABLE_ORDER = [
  "settings",
  "lessonProgress",
  "trainingPlans",
  "trainingPlanItems",
  "trainingSessions",
  "exerciseSubmissions",
  "exerciseRevisions",
  "reviewCards",
  "reviewHistory",
  "masteryAssessments",
  "masteryEvidence",
  "bookmarks",
  "highlights",
  "notes",
  "journalEntries",
  "portfolioItems",
  "portfolioVersions",
  "personalReferences",
  "customKnowledgeNodes",
  "customKnowledgeEdges",
  "milestones",
];
const CHUNK = 150;

interface Summary {
  ok: boolean;
  errors: string[];
  counts: Record<string, number>;
  total: number;
  exportedAt: string | null;
}

async function post(body: unknown) {
  const res = await fetch("/api/backup/restore", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) throw new Error(String(data.error ?? res.statusText));
  return data;
}

export function RestorePanel() {
  const [backup, setBackup] = useState<{ tables: Record<string, unknown[]> } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onFile(file: File | undefined) {
    setSummary(null);
    setBackup(null);
    setError(null);
    setStatus(null);
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setError("ไฟล์ใหญ่เกิน 25 MB");
      return;
    }
    try {
      const parsed = JSON.parse(await file.text()) as { tables: Record<string, unknown[]> };
      setBusy(true);
      const result = (await post({ phase: "validate", backup: parsed })) as unknown as Summary;
      setSummary(result);
      if (result.ok) setBackup(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : "อ่านไฟล์ไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!backup || confirm !== "RESTORE") return;
    setBusy(true);
    setError(null);
    try {
      setStatus("กำลังลบข้อมูลปัจจุบัน…");
      await post({ phase: "wipe", confirm: "RESTORE" });
      let done = 0;
      for (const table of TABLE_ORDER) {
        const rows = backup.tables[table] ?? [];
        for (let i = 0; i < rows.length; i += CHUNK) {
          await post({ phase: "insert", table, rows: rows.slice(i, i + CHUNK) });
          done += Math.min(CHUNK, rows.length - i);
          setStatus(`กำลังกู้คืน ${done}/${summary?.total ?? "?"} แถว (${table})`);
        }
      }
      setStatus(`กู้คืนสำเร็จ ${done} แถว — กำลังโหลดใหม่…`);
      window.setTimeout(() => window.location.assign("/"), 800);
    } catch (e) {
      setError(`กู้คืนไม่สำเร็จ: ${e instanceof Error ? e.message : String(e)} — ข้อมูลอาจไม่ครบ ให้กู้คืนจากไฟล์สำรองอีกครั้ง`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Notice tone="warning">
        การกู้คืนจะ <strong>ลบข้อมูลทั้งหมดของคุณในระบบ</strong> แล้วแทนที่ด้วยข้อมูลจากไฟล์สำรอง ดาวน์โหลดไฟล์สำรองปัจจุบันเก็บไว้ก่อนเสมอ
      </Notice>
      <input
        type="file"
        accept="application/json,.json"
        disabled={busy}
        onChange={(e) => void onFile(e.target.files?.[0])}
        className="text-xs text-muted file:mr-3 file:rounded-md file:border file:border-border file:bg-elevated file:px-3 file:py-1.5 file:text-text"
        aria-label="เลือกไฟล์สำรอง"
      />
      {summary ? (
        summary.ok ? (
          <div className="rounded-lg border border-border p-3 text-xs">
            <p className="text-success">ไฟล์ถูกต้อง · {summary.total} แถว{summary.exportedAt ? ` · สำรองเมื่อ ${summary.exportedAt}` : ""}</p>
            <p className="mt-1 text-muted">
              {Object.entries(summary.counts)
                .filter(([, n]) => n > 0)
                .map(([t, n]) => `${t} ${n}`)
                .join(" · ")}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Input value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder='พิมพ์ "RESTORE" เพื่อยืนยัน' className="max-w-56" aria-label="ยืนยันการกู้คืน" />
              <Button variant="danger" disabled={busy || confirm !== "RESTORE"} onClick={() => void restore()}>
                ลบข้อมูลปัจจุบันและกู้คืน
              </Button>
            </div>
          </div>
        ) : (
          <Notice tone="danger">
            ไฟล์ไม่ผ่านการตรวจสอบ — ไม่มีการเปลี่ยนแปลงข้อมูล
            <ul className="mt-1 list-disc pl-4">
              {summary.errors.slice(0, 10).map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Notice>
        )
      ) : null}
      {status ? <p className="text-xs text-muted">{status}</p> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}
    </div>
  );
}
