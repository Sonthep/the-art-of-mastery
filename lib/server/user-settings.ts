import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { DEFAULT_TRAINING_TEMPLATE, TRAINING_TYPE_KEYS, type TrainingType } from "@/lib/domain/constants";
import { parseIntervals } from "@/lib/domain/srs";
import { DEFAULT_TIMEZONE, isValidTimeZone, localDate } from "@/lib/utils/dates";
import { getDb, schema } from "./db";
import { parseNumberArray } from "./forms";
import { requireUser, type CurrentUser } from "./session";

export interface UserSettings {
  theme: "dark" | "light";
  language: "th" | "en";
  timezone: string;
  dailyTargetMinutes: number;
  reviewIntervals: number[];
  trainingTemplate: { category: TrainingType; minutes: number }[];
  restDays: number[];
  readingFontSize: number;
  readingWidth: "narrow" | "medium" | "wide";
}

export function parseTemplate(json: string | null | undefined): { category: TrainingType; minutes: number }[] {
  try {
    const v = JSON.parse(json ?? "") as unknown;
    if (!Array.isArray(v)) return [...DEFAULT_TRAINING_TEMPLATE];
    const items = v
      .filter(
        (x): x is { category: TrainingType; minutes: number } =>
          typeof x === "object" &&
          x !== null &&
          (TRAINING_TYPE_KEYS as readonly string[]).includes((x as { category: string }).category) &&
          Number.isInteger((x as { minutes: number }).minutes),
      )
      .map((x) => ({ category: x.category, minutes: Math.min(600, Math.max(1, x.minutes)) }));
    return items.length ? items : [...DEFAULT_TRAINING_TEMPLATE];
  } catch {
    return [...DEFAULT_TRAINING_TEMPLATE];
  }
}

export const getUserSettings = cache(async (): Promise<UserSettings> => {
  const user = await requireUser();
  const row = await getDb().query.settings.findFirst({ where: eq(schema.settings.userId, user.id) });
  return {
    theme: row?.theme === "light" ? "light" : "dark",
    language: row?.language === "en" ? "en" : "th",
    timezone: row?.timezone && isValidTimeZone(row.timezone) ? row.timezone : DEFAULT_TIMEZONE,
    dailyTargetMinutes: row?.dailyTargetMinutes ?? 60,
    reviewIntervals: parseIntervals(row?.reviewIntervals),
    trainingTemplate: parseTemplate(row?.trainingTemplate),
    restDays: parseNumberArray(row?.restDays).filter((d) => d >= 0 && d <= 6),
    readingFontSize: row?.readingFontSize ?? 18,
    readingWidth: row?.readingWidth === "narrow" || row?.readingWidth === "wide" ? row.readingWidth : "medium",
  };
});

/** Authenticated user + settings + today's local date, the common page context. */
export async function getContext(): Promise<{ user: CurrentUser; settings: UserSettings; today: string }> {
  const user = await requireUser();
  const settings = await getUserSettings();
  return { user, settings, today: localDate(settings.timezone) };
}
