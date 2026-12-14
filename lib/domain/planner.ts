/** Pure planner helpers (no DB access) — unit tested. */
import { weekday } from "@/lib/utils/dates";

export type Recurrence = "none" | "daily" | "weekdays" | "custom";

export interface TemplateLike {
  id: string;
  recurrence: string;
  recurrenceDays: number[];
}

export function templateMatchesDate(t: TemplateLike, ymd: string): boolean {
  const wd = weekday(ymd);
  switch (t.recurrence) {
    case "daily":
      return true;
    case "weekdays":
      return wd >= 1 && wd <= 5;
    case "custom":
      return t.recurrenceDays.includes(wd);
    default:
      return false;
  }
}

/** Most specific matching template: custom > weekdays > daily. */
export function pickTemplate<T extends TemplateLike>(templates: T[], ymd: string): T | undefined {
  const rank: Record<string, number> = { custom: 3, weekdays: 2, daily: 1 };
  return templates
    .filter((t) => templateMatchesDate(t, ymd))
    .sort((a, b) => (rank[b.recurrence] ?? 0) - (rank[a.recurrence] ?? 0))[0];
}

export function planTotals(items: { plannedMinutes: number; actualMinutes: number | null; completed: boolean }[]) {
  const planned = items.reduce((s, i) => s + i.plannedMinutes, 0);
  const done = items.filter((i) => i.completed);
  const actual = done.reduce((s, i) => s + (i.actualMinutes ?? i.plannedMinutes), 0);
  return {
    planned,
    actual,
    completedCount: done.length,
    total: items.length,
    percent: items.length ? Math.round((done.length / items.length) * 100) : 0,
  };
}
