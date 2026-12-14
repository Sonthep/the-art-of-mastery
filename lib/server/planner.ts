import "server-only";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { pickTemplate } from "@/lib/domain/planner";
import { trainingTypeLabel } from "@/lib/domain/constants";
import { getDb, schema } from "./db";
import { parseNumberArray } from "./forms";
import type { UserSettings } from "./user-settings";
import { newId } from "@/lib/utils/id";
import { weekday } from "@/lib/utils/dates";

export type PlanRow = typeof schema.trainingPlans.$inferSelect;
export type PlanItemRow = typeof schema.trainingPlanItems.$inferSelect;
export interface PlanWithItems extends PlanRow {
  items: PlanItemRow[];
  recurrenceDayList: number[];
}

async function attachItems(plans: PlanRow[]): Promise<PlanWithItems[]> {
  if (plans.length === 0) return [];
  const items = await getDb()
    .select()
    .from(schema.trainingPlanItems)
    .where(
      inArray(
        schema.trainingPlanItems.planId,
        plans.map((p) => p.id),
      ),
    )
    .orderBy(asc(schema.trainingPlanItems.sortOrder));
  return plans.map((p) => ({
    ...p,
    items: items.filter((i) => i.planId === p.id),
    recurrenceDayList: parseNumberArray(p.recurrenceDays),
  }));
}

export async function getPlanForDate(userId: string, date: string): Promise<PlanWithItems | null> {
  const plan = await getDb().query.trainingPlans.findFirst({
    where: and(
      eq(schema.trainingPlans.userId, userId),
      eq(schema.trainingPlans.planDate, date),
      eq(schema.trainingPlans.isTemplate, false),
    ),
  });
  if (!plan) return null;
  return (await attachItems([plan]))[0] ?? null;
}

export async function getTemplates(userId: string): Promise<PlanWithItems[]> {
  const plans = await getDb()
    .select()
    .from(schema.trainingPlans)
    .where(and(eq(schema.trainingPlans.userId, userId), eq(schema.trainingPlans.isTemplate, true), isNull(schema.trainingPlans.planDate)))
    .orderBy(asc(schema.trainingPlans.title));
  return attachItems(plans);
}

export function suggestedTemplate(templates: PlanWithItems[], date: string) {
  return pickTemplate(
    templates.map((t) => ({ ...t, recurrenceDays: t.recurrenceDayList })),
    date,
  );
}

export function isConfiguredRestDay(settings: UserSettings, date: string): boolean {
  return settings.restDays.includes(weekday(date));
}

/**
 * Creates the plan for `date` from a saved template, or from the default
 * template in settings when templateId is null. Returns the new plan id.
 */
export async function materializePlan(
  userId: string,
  date: string,
  settings: UserSettings,
  templateId: string | null,
  opts: { restDay?: boolean } = {},
): Promise<string> {
  const db = getDb();
  const existing = await getPlanForDate(userId, date);
  if (existing) return existing.id;

  let items: { category: string; title: string; plannedMinutes: number; disciplineId: string | null; lessonId: string | null; exerciseId: string | null; scheduledTime: string | null }[];
  let title = "แผนการฝึกประจำวัน";
  let target = settings.dailyTargetMinutes;

  if (opts.restDay) {
    items = [];
    title = "วันพัก";
    target = 0;
  } else if (templateId) {
    const template = (await getTemplates(userId)).find((t) => t.id === templateId);
    if (!template) throw new Error("Template not found");
    title = template.title;
    target = template.targetMinutes;
    items = template.items.map((i) => ({
      category: i.category,
      title: i.title,
      plannedMinutes: i.plannedMinutes,
      disciplineId: i.disciplineId,
      lessonId: i.lessonId,
      exerciseId: i.exerciseId,
      scheduledTime: i.scheduledTime,
    }));
  } else {
    items = settings.trainingTemplate.map((t) => ({
      category: t.category,
      title: trainingTypeLabel(t.category),
      plannedMinutes: t.minutes,
      disciplineId: null,
      lessonId: null,
      exerciseId: null,
      scheduledTime: null,
    }));
    target = settings.trainingTemplate.reduce((s, t) => s + t.minutes, 0);
  }

  const planId = newId();
  const statements: BatchItem<"sqlite">[] = [
    db.insert(schema.trainingPlans).values({
      id: planId,
      userId,
      planDate: date,
      title,
      targetMinutes: target,
      isRestDay: Boolean(opts.restDay),
      isTemplate: false,
      sourceTemplateId: templateId,
    }),
    ...items.map((i, idx) =>
      db.insert(schema.trainingPlanItems).values({ id: newId(), planId, userId, sortOrder: idx, ...i }),
    ),
  ];
  await db.batch(statements as [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]);
  return planId;
}
