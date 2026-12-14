/**
 * Calendar-day helpers. Local days are always YYYY-MM-DD strings in the
 * user's timezone (default Asia/Bangkok); arithmetic is done in UTC on those
 * strings so results never depend on the server's own timezone.
 */

export const DEFAULT_TIMEZONE = "Asia/Bangkok";

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export function isYmd(value: string): boolean {
  if (!YMD.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date of `instant` in `timeZone`, as YYYY-MM-DD. */
export function localDate(timeZone: string = DEFAULT_TIMEZONE, instant: Date = new Date()): string {
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(ymd: string): number {
  return new Date(`${ymd}T00:00:00Z`).getUTCDay();
}

export function dateRange(start: string, end: string): string[] {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}

export const WEEKDAYS = [
  { value: 0, short: "อา", label: "Sun" },
  { value: 1, short: "จ", label: "Mon" },
  { value: 2, short: "อ", label: "Tue" },
  { value: 3, short: "พ", label: "Wed" },
  { value: 4, short: "พฤ", label: "Thu" },
  { value: 5, short: "ศ", label: "Fri" },
  { value: 6, short: "ส", label: "Sat" },
] as const;

export function formatDate(ymd: string, locale = "th-TH"): string {
  if (!isYmd(ymd)) return ymd;
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${ymd}T00:00:00Z`));
}

export function formatDateTime(iso: string | null | undefined, timeZone = DEFAULT_TIMEZONE, locale = "th-TH"): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(locale, {
    timeZone: isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIMEZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatMinutes(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h === 0) return `${r} นาที`;
  return r === 0 ? `${h} ชม.` : `${h} ชม. ${r} นาที`;
}

/**
 * Consecutive-day streak ending today (or yesterday, so a streak is not
 * broken before the user has had a chance to practise today).
 */
export function computeStreak(activeDays: Iterable<string>, today: string): { current: number; longest: number } {
  const set = new Set(activeDays);
  let current = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  const sorted = [...set].filter(isYmd).sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sorted) {
    run = prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { current, longest };
}
