"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { TRAINING_TYPE_KEYS } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, optionalText, parseForm, stringArray } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { isValidTimeZone } from "@/lib/utils/dates";

const settingsSchema = z.object({
  displayName: optionalText(100),
  theme: z.enum(["dark", "light"]),
  language: z.enum(["th", "en"]),
  timezone: z.string().max(64).refine(isValidTimeZone, "Unknown timezone"),
  dailyTargetMinutes: z.coerce.number().int().min(5).max(1440),
  reviewIntervals: z
    .string()
    .max(200)
    .transform((s) => s.split(/[,\s]+/).filter(Boolean).map(Number))
    .refine((a) => a.length >= 1 && a.length <= 20 && a.every((n) => Number.isInteger(n) && n > 0 && n <= 3650), "Intervals must be positive whole days")
    .refine((a) => a.every((n, i) => i === 0 || n > a[i - 1]!), "Intervals must be strictly increasing"),
  restDays: stringArray,
  readingFontSize: z.coerce.number().int().min(14).max(26),
  readingWidth: z.enum(["narrow", "medium", "wide"]),
  templateCategory: stringArray,
  templateMinutes: stringArray,
});

export async function saveSettings(form: FormData) {
  const user = await requireUser();
  const v = parseForm(settingsSchema, form);
  const template = v.templateCategory
    .map((category, i) => ({ category, minutes: Number(v.templateMinutes[i]) }))
    .filter((t) => t.category && Number.isInteger(t.minutes) && t.minutes > 0);
  const templateParsed = z
    .array(z.object({ category: z.enum(TRAINING_TYPE_KEYS), minutes: z.number().int().min(1).max(600) }))
    .min(1, "Template needs at least one block")
    .max(12)
    .parse(template);
  const restDays = [...new Set(v.restDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  const db = getDb();
  await db.batch([
    db
      .update(schema.settings)
      .set({
        theme: v.theme,
        language: v.language,
        timezone: v.timezone,
        dailyTargetMinutes: v.dailyTargetMinutes,
        reviewIntervals: JSON.stringify(v.reviewIntervals),
        restDays: JSON.stringify(restDays),
        readingFontSize: v.readingFontSize,
        readingWidth: v.readingWidth,
        trainingTemplate: JSON.stringify(templateParsed),
        updatedAt: nowIso(),
      })
      .where(eq(schema.settings.userId, user.id)),
    db.update(schema.profiles).set({ displayName: v.displayName, updatedAt: nowIso() }).where(eq(schema.profiles.id, user.id)),
  ]);
  revalidatePath("/", "layout");
  redirect("/settings?saved=1");
}
