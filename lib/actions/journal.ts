"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getConcept, getDiscipline, getLesson } from "@/lib/content/registry";
import { JOURNAL_TYPE_KEYS } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, parseForm, tagsField, text } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { isYmd } from "@/lib/utils/dates";
import { newId } from "@/lib/utils/id";

const optionalRef = z
  .string()
  .max(200)
  .optional()
  .transform((v) => v || null);

const entrySchema = z.object({
  entryType: z.enum(JOURNAL_TYPE_KEYS),
  title: text(200),
  body: z.string().max(100_000).default(""),
  tags: tagsField,
  entryDate: z.string().refine(isYmd, "Invalid date"),
  disciplineId: optionalRef,
  lessonId: optionalRef,
  conceptId: optionalRef,
});

function validateRefs(v: z.infer<typeof entrySchema>) {
  if (v.disciplineId && !getDiscipline(v.disciplineId)) throw new Error("Unknown discipline");
  if (v.lessonId && !getLesson(v.lessonId)) throw new Error("Unknown lesson");
  if (v.conceptId && !getConcept(v.conceptId)) throw new Error("Unknown concept");
}

export async function createJournalEntry(form: FormData) {
  const user = await requireUser();
  const v = parseForm(entrySchema, form);
  validateRefs(v);
  const id = newId();
  await getDb().insert(schema.journalEntries).values({ id, userId: user.id, ...v });
  revalidatePath("/journal");
  revalidatePath("/");
  revalidatePath("/dashboard");
  redirect(`/journal/${id}`);
}

export async function updateJournalEntry(form: FormData) {
  const user = await requireUser();
  const v = parseForm(entrySchema.extend({ id: z.string().max(64) }), form);
  validateRefs(v);
  const { id, ...fields } = v;
  await getDb()
    .update(schema.journalEntries)
    .set({ ...fields, updatedAt: nowIso() })
    .where(and(eq(schema.journalEntries.id, id), eq(schema.journalEntries.userId, user.id)));
  revalidatePath("/journal");
  redirect(`/journal/${id}`);
}

export async function deleteJournalEntry(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.journalEntries).where(and(eq(schema.journalEntries.id, id), eq(schema.journalEntries.userId, user.id)));
  revalidatePath("/journal");
  redirect("/journal");
}
