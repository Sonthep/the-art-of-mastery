"use server";

import { z } from "zod";
import { and, asc, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLesson } from "@/lib/content/registry";
import { TRAINING_TYPE_KEYS } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { checkbox, nowIso, optionalInt, optionalText, parseForm, stringArray, text } from "@/lib/server/forms";
import { materializePlan } from "@/lib/server/planner";
import { getContext } from "@/lib/server/user-settings";
import { requireUser } from "@/lib/server/session";
import { isYmd } from "@/lib/utils/dates";
import { newId } from "@/lib/utils/id";

const ymd = z.string().refine(isYmd, "Invalid date");
const id = z.string().max(64);

function safeReturnTo(v: string | null | undefined): string | null {
  if (!v || !v.startsWith("/") || v.startsWith("//")) return null;
  return v;
}

function done(date?: string | null, returnTo?: string | null) {
  revalidatePath("/planner");
  revalidatePath("/");
  revalidatePath("/dashboard");
  const target = safeReturnTo(returnTo);
  redirect(target ?? (date ? `/planner?date=${date}` : "/planner"));
}

async function ownedPlan(userId: string, planId: string) {
  const plan = await getDb().query.trainingPlans.findFirst({
    where: and(eq(schema.trainingPlans.id, planId), eq(schema.trainingPlans.userId, userId)),
  });
  if (!plan) throw new Error("Plan not found");
  return plan;
}

async function ownedItem(userId: string, itemId: string) {
  const item = await getDb().query.trainingPlanItems.findFirst({
    where: and(eq(schema.trainingPlanItems.id, itemId), eq(schema.trainingPlanItems.userId, userId)),
  });
  if (!item) throw new Error("Item not found");
  return item;
}

export async function createPlan(form: FormData) {
  const { user, settings } = await getContext();
  const v = parseForm(
    z.object({ date: ymd, templateId: z.string().max(64).optional(), restDay: checkbox, returnTo: z.string().max(200).optional() }),
    form,
  );
  await materializePlan(user.id, v.date, settings, v.templateId || null, { restDay: v.restDay });
  done(v.date, v.returnTo);
}

const itemSchema = z.object({
  planId: id,
  category: z.enum(TRAINING_TYPE_KEYS),
  title: text(200),
  plannedMinutes: z.coerce.number().int().min(1).max(600),
  scheduledTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional()
    .or(z.literal(""))
    .transform((v) => v || null),
  lessonId: z
    .string()
    .max(200)
    .optional()
    .transform((v) => v || null),
});

export async function addPlanItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(itemSchema, form);
  const plan = await ownedPlan(user.id, v.planId);
  const lesson = v.lessonId ? getLesson(v.lessonId) : null;
  if (v.lessonId && !lesson) throw new Error("Unknown lesson");
  const [row] = await getDb()
    .select({ max: sql<number>`coalesce(max(${schema.trainingPlanItems.sortOrder}), -1)` })
    .from(schema.trainingPlanItems)
    .where(eq(schema.trainingPlanItems.planId, plan.id));
  await getDb().insert(schema.trainingPlanItems).values({
    id: newId(),
    planId: plan.id,
    userId: user.id,
    sortOrder: Number(row?.max ?? -1) + 1,
    category: v.category,
    title: v.title,
    plannedMinutes: v.plannedMinutes,
    scheduledTime: v.scheduledTime,
    lessonId: lesson?.id ?? null,
    disciplineId: lesson?.disciplineId ?? null,
  });
  done(plan.planDate);
}

export async function updatePlanItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(itemSchema.omit({ planId: true, lessonId: true }).extend({ id }), form);
  const item = await ownedItem(user.id, v.id);
  await getDb()
    .update(schema.trainingPlanItems)
    .set({ category: v.category, title: v.title, plannedMinutes: v.plannedMinutes, scheduledTime: v.scheduledTime })
    .where(eq(schema.trainingPlanItems.id, item.id));
  const plan = await ownedPlan(user.id, item.planId);
  done(plan.planDate);
}

export async function togglePlanItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({ id, actualMinutes: optionalInt(0, 600), returnTo: z.string().max(200).optional() }),
    form,
  );
  const item = await ownedItem(user.id, v.id);
  await getDb()
    .update(schema.trainingPlanItems)
    .set(
      item.completed
        ? { completed: false, completedAt: null, actualMinutes: null }
        : { completed: true, completedAt: nowIso(), actualMinutes: v.actualMinutes ?? item.plannedMinutes },
    )
    .where(eq(schema.trainingPlanItems.id, item.id));
  const plan = await ownedPlan(user.id, item.planId);
  done(plan.planDate, v.returnTo);
}

export async function movePlanItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(z.object({ id, direction: z.enum(["up", "down"]) }), form);
  const item = await ownedItem(user.id, v.id);
  const db = getDb();
  const items = await db
    .select()
    .from(schema.trainingPlanItems)
    .where(eq(schema.trainingPlanItems.planId, item.planId))
    .orderBy(asc(schema.trainingPlanItems.sortOrder));
  const idx = items.findIndex((i) => i.id === item.id);
  const swap = items[v.direction === "up" ? idx - 1 : idx + 1];
  if (swap) {
    const reordered = [...items];
    reordered[idx] = swap;
    reordered[v.direction === "up" ? idx - 1 : idx + 1] = item;
    for (const [i, it] of reordered.entries()) {
      await db.update(schema.trainingPlanItems).set({ sortOrder: i }).where(eq(schema.trainingPlanItems.id, it.id));
    }
  }
  const plan = await ownedPlan(user.id, item.planId);
  done(plan.planDate);
}

export async function deletePlanItem(form: FormData) {
  const user = await requireUser();
  const item = await ownedItem(user.id, id.parse(form.get("id")));
  await getDb().delete(schema.trainingPlanItems).where(eq(schema.trainingPlanItems.id, item.id));
  const plan = await ownedPlan(user.id, item.planId);
  done(plan.planDate);
}

export async function updatePlan(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({ id, title: text(200), targetMinutes: z.coerce.number().int().min(0).max(1440), isRestDay: checkbox, notes: optionalText(10_000) }),
    form,
  );
  const plan = await ownedPlan(user.id, v.id);
  await getDb()
    .update(schema.trainingPlans)
    .set({ title: v.title, targetMinutes: v.targetMinutes, isRestDay: v.isRestDay, notes: v.notes, updatedAt: nowIso() })
    .where(eq(schema.trainingPlans.id, plan.id));
  done(plan.planDate);
}

export async function deletePlan(form: FormData) {
  const user = await requireUser();
  const plan = await ownedPlan(user.id, id.parse(form.get("id")));
  await getDb().delete(schema.trainingPlans).where(eq(schema.trainingPlans.id, plan.id));
  done(plan.isTemplate ? null : plan.planDate);
}

const templateSchema = z.object({
  planId: id,
  title: text(200),
  recurrence: z.enum(["none", "daily", "weekdays", "custom"]),
  recurrenceDays: stringArray,
});

/** Saves a day's plan as a reusable (optionally recurring) template. */
export async function saveAsTemplate(form: FormData) {
  const user = await requireUser();
  const v = parseForm(templateSchema, form);
  const plan = await ownedPlan(user.id, v.planId);
  const days = [...new Set(v.recurrenceDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  const db = getDb();
  const items = await db.select().from(schema.trainingPlanItems).where(eq(schema.trainingPlanItems.planId, plan.id));
  const templateId = newId();
  await db.insert(schema.trainingPlans).values({
    id: templateId,
    userId: user.id,
    planDate: null,
    title: v.title,
    targetMinutes: items.reduce((s, i) => s + i.plannedMinutes, 0),
    isTemplate: true,
    recurrence: v.recurrence,
    recurrenceDays: JSON.stringify(days),
  });
  for (const i of items) {
    await db.insert(schema.trainingPlanItems).values({
      id: newId(),
      planId: templateId,
      userId: user.id,
      sortOrder: i.sortOrder,
      category: i.category,
      title: i.title,
      plannedMinutes: i.plannedMinutes,
      scheduledTime: i.scheduledTime,
      lessonId: i.lessonId,
      disciplineId: i.disciplineId,
    });
  }
  done(plan.planDate);
}

export async function updateTemplateRecurrence(form: FormData) {
  const user = await requireUser();
  const v = parseForm(templateSchema.omit({ planId: true }).extend({ id }), form);
  const tpl = await ownedPlan(user.id, v.id);
  if (!tpl.isTemplate) throw new Error("Not a template");
  const days = [...new Set(v.recurrenceDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  await getDb()
    .update(schema.trainingPlans)
    .set({ title: v.title, recurrence: v.recurrence, recurrenceDays: JSON.stringify(days), updatedAt: nowIso() })
    .where(eq(schema.trainingPlans.id, tpl.id));
  done(null);
}

