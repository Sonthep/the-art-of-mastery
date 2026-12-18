"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDiscipline, registry } from "@/lib/content/registry";
import { getDb, schema } from "@/lib/server/db";
import { optionalText, parseForm, text } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

function assertSkill(disciplineId: string, skillKey: string) {
  if (!getDiscipline(disciplineId)) throw new Error("Unknown discipline");
  if (skillKey !== disciplineId) {
    const topic = registry.topics[skillKey];
    if (!topic || topic.disciplineId !== disciplineId) throw new Error("Unknown skill");
  }
}

const assessmentSchema = z.object({
  disciplineId: z.string().max(100),
  skillKey: z.string().max(200),
  level: z.coerce.number().int().min(0).max(5),
  selfAssessment: optionalText(),
  practicalPerformance: optionalText(),
  realWorldApplications: optionalText(),
  weaknesses: optionalText(),
  improvementPlan: optionalText(),
});

/**
 * Records a mastery assessment. Levels are set only here, by deliberate
 * self-assessment against evidence — never as a side effect of lesson completion.
 */
export async function createAssessment(form: FormData) {
  const user = await requireUser();
  const v = parseForm(assessmentSchema, form);
  assertSkill(v.disciplineId, v.skillKey);
  if (v.level >= 3 && !v.practicalPerformance && !v.realWorldApplications) {
    throw new Error("Levels 3+ require evidence of practical performance or real-world application");
  }
  await getDb().insert(schema.masteryAssessments).values({ id: newId(), userId: user.id, ...v });
  revalidatePath("/progress/mastery");
  revalidatePath("/");
  revalidatePath("/dashboard");
}

export async function deleteAssessment(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb()
    .delete(schema.masteryAssessments)
    .where(and(eq(schema.masteryAssessments.id, id), eq(schema.masteryAssessments.userId, user.id)));
  revalidatePath("/progress/mastery");
  revalidatePath("/");
  revalidatePath("/dashboard");
}

const evidenceSchema = z.object({
  disciplineId: z.string().max(100),
  skillKey: z.string().max(200),
  evidenceType: z.enum(["text", "submission", "portfolio", "journal", "session"]),
  title: text(200),
  description: optionalText(),
  linkedId: z
    .string()
    .max(64)
    .optional()
    .transform((v) => v || null),
});

export async function addEvidence(form: FormData) {
  const user = await requireUser();
  const v = parseForm(evidenceSchema, form);
  assertSkill(v.disciplineId, v.skillKey);
  await getDb()
    .insert(schema.masteryEvidence)
    .values({
      id: newId(),
      userId: user.id,
      disciplineId: v.disciplineId,
      skillKey: v.skillKey,
      evidenceType: v.evidenceType,
      title: v.title,
      description: v.description,
      linkedType: v.linkedId ? v.evidenceType : null,
      linkedId: v.linkedId,
    });
  revalidatePath("/progress/mastery");
}

export async function deleteEvidence(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb()
    .delete(schema.masteryEvidence)
    .where(and(eq(schema.masteryEvidence.id, id), eq(schema.masteryEvidence.userId, user.id)));
  revalidatePath("/progress/mastery");
}
