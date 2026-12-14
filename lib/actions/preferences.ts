"use server";

import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/server/db";
import { requireUser } from "@/lib/server/session";
import { nowIso } from "@/lib/server/forms";

const themeSchema = z.enum(["dark", "light"]);

export async function setTheme(theme: string): Promise<void> {
  const user = await requireUser();
  const value = themeSchema.parse(theme);
  await getDb().update(schema.settings).set({ theme: value, updatedAt: nowIso() }).where(eq(schema.settings.userId, user.id));
}

const readingSchema = z.object({
  fontSize: z.number().int().min(14).max(26),
  width: z.enum(["narrow", "medium", "wide"]),
});

export async function setReadingPreferences(input: { fontSize: number; width: string }): Promise<void> {
  const user = await requireUser();
  const v = readingSchema.parse(input);
  await getDb()
    .update(schema.settings)
    .set({ readingFontSize: v.fontSize, readingWidth: v.width, updatedAt: nowIso() })
    .where(eq(schema.settings.userId, user.id));
}
