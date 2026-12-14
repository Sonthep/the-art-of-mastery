"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDiscipline } from "@/lib/content/registry";
import { REVIEW_RATINGS } from "@/lib/domain/constants";
import { initialCard, schedule } from "@/lib/domain/srs";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, optionalText, parseForm, text } from "@/lib/server/forms";
import { getContext } from "@/lib/server/user-settings";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

const rateSchema = z.object({ cardId: z.string().max(64), rating: z.enum(REVIEW_RATINGS) });

export async function rateCard(cardId: string, rating: string) {
  const { user, settings, today } = await getContext();
  const v = rateSchema.parse({ cardId, rating });
  const db = getDb();
  const card = await db.query.reviewCards.findFirst({
    where: and(eq(schema.reviewCards.id, v.cardId), eq(schema.reviewCards.userId, user.id)),
  });
  if (!card) throw new Error("Card not found");
  const next = schedule(card, v.rating, today, settings.reviewIntervals);
  const now = nowIso();
  await db.batch([
    db
      .update(schema.reviewCards)
      .set({
        stepIndex: next.stepIndex,
        intervalDays: next.intervalDays,
        dueDate: next.dueDate,
        reviewCount: next.reviewCount,
        lapses: next.lapses,
        lastReviewedAt: now,
      })
      .where(eq(schema.reviewCards.id, card.id)),
    db.insert(schema.reviewHistory).values({
      id: newId(),
      cardId: card.id,
      userId: user.id,
      rating: v.rating,
      previousStep: card.stepIndex,
      newStep: next.stepIndex,
      previousInterval: card.intervalDays,
      newInterval: next.intervalDays,
      dueDateAfter: next.dueDate,
      localDate: today,
    }),
  ]);
  return { dueDate: next.dueDate, intervalDays: next.intervalDays };
}

const cardSchema = z.object({
  prompt: text(2000),
  answer: optionalText(10_000),
  disciplineId: z
    .string()
    .max(100)
    .optional()
    .transform((v) => v || null),
});

export async function createCard(form: FormData) {
  const { user, settings, today } = await getContext();
  const v = parseForm(cardSchema, form);
  if (v.disciplineId && !getDiscipline(v.disciplineId)) throw new Error("Unknown discipline");
  const init = initialCard(today, settings.reviewIntervals);
  await getDb().insert(schema.reviewCards).values({
    id: newId(),
    userId: user.id,
    disciplineId: v.disciplineId,
    prompt: v.prompt,
    answer: v.answer,
    stepIndex: init.stepIndex,
    intervalDays: init.intervalDays,
    // Custom cards are due immediately so they can be practised the same day.
    dueDate: today,
  });
  revalidatePath("/review");
}

export async function updateCard(form: FormData) {
  const user = await requireUser();
  const v = parseForm(cardSchema.extend({ id: z.string().max(64) }), form);
  await getDb()
    .update(schema.reviewCards)
    .set({ prompt: v.prompt, answer: v.answer, disciplineId: v.disciplineId })
    .where(and(eq(schema.reviewCards.id, v.id), eq(schema.reviewCards.userId, user.id)));
  revalidatePath("/review");
}

export async function toggleSuspend(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  const card = await getDb().query.reviewCards.findFirst({
    where: and(eq(schema.reviewCards.id, id), eq(schema.reviewCards.userId, user.id)),
  });
  if (!card) return;
  await getDb().update(schema.reviewCards).set({ suspended: !card.suspended }).where(eq(schema.reviewCards.id, id));
  revalidatePath("/review");
}

export async function deleteCard(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.reviewCards).where(and(eq(schema.reviewCards.id, id), eq(schema.reviewCards.userId, user.id)));
  revalidatePath("/review");
}
