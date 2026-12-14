"use server";

import { z } from "zod";
import { and, eq, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getConcept, getDiscipline, getLesson } from "@/lib/content/registry";
import {
  KNOWLEDGE_CATEGORY_KEYS,
  READING_STATUSES,
  REFERENCE_SOURCE_TYPE_KEYS,
  RELATION_TYPE_KEYS,
  VERIFICATION_STATUSES,
} from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, optionalInt, optionalText, parseForm, tagsField, text } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

/* ---------------- Personal references ---------------- */

const httpUrl = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || /^https?:\/\//i.test(v), "URL must start with http:// or https://");

const referenceSchema = z.object({
  title: text(300),
  author: optionalText(300),
  publicationYear: optionalInt(-3000, 2100),
  sourceType: z.enum(REFERENCE_SOURCE_TYPE_KEYS),
  url: httpUrl,
  doi: optionalText(200),
  isbn: optionalText(40),
  verificationStatus: z.enum(VERIFICATION_STATUSES),
  readingStatus: z.enum(READING_STATUSES),
  relatedLessons: z
    .string()
    .optional()
    .transform((v) =>
      JSON.stringify(
        (v ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s && getLesson(s))
          .slice(0, 50),
      ),
    ),
  notes: optionalText(),
});

export async function createReference(form: FormData) {
  const user = await requireUser();
  const v = parseForm(referenceSchema, form);
  await getDb().insert(schema.personalReferences).values({ id: newId(), userId: user.id, ...v });
  revalidatePath("/references");
}

export async function updateReference(form: FormData) {
  const user = await requireUser();
  const v = parseForm(referenceSchema.extend({ id: z.string().max(64) }), form);
  const { id, ...fields } = v;
  await getDb()
    .update(schema.personalReferences)
    .set({ ...fields, updatedAt: nowIso() })
    .where(and(eq(schema.personalReferences.id, id), eq(schema.personalReferences.userId, user.id)));
  revalidatePath("/references");
}

export async function deleteReference(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.personalReferences).where(and(eq(schema.personalReferences.id, id), eq(schema.personalReferences.userId, user.id)));
  revalidatePath("/references");
}

/* ---------------- Custom knowledge nodes & edges ---------------- */

const nodeSchema = z.object({
  label: text(200),
  category: z.enum(KNOWLEDGE_CATEGORY_KEYS),
  summary: optionalText(2000),
  body: optionalText(100_000),
  tags: tagsField,
  disciplineId: z
    .string()
    .max(100)
    .optional()
    .transform((v) => v || null)
    .refine((v) => v === null || Boolean(getDiscipline(v)), "Unknown discipline"),
});

export async function createNode(form: FormData) {
  const user = await requireUser();
  const v = parseForm(nodeSchema, form);
  const id = newId();
  await getDb().insert(schema.customKnowledgeNodes).values({ id, userId: user.id, ...v });
  revalidatePath("/library");
  redirect(`/library/custom/${id}`);
}

export async function updateNode(form: FormData) {
  const user = await requireUser();
  const v = parseForm(nodeSchema.extend({ id: z.string().max(64) }), form);
  const { id, ...fields } = v;
  await getDb()
    .update(schema.customKnowledgeNodes)
    .set({ ...fields, updatedAt: nowIso() })
    .where(and(eq(schema.customKnowledgeNodes.id, id), eq(schema.customKnowledgeNodes.userId, user.id)));
  revalidatePath(`/library/custom/${id}`);
  redirect(`/library/custom/${id}`);
}

export async function deleteNode(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  const db = getDb();
  const ref = `custom:${id}`;
  await db.batch([
    db
      .delete(schema.customKnowledgeEdges)
      .where(and(eq(schema.customKnowledgeEdges.userId, user.id), or(eq(schema.customKnowledgeEdges.sourceRef, ref), eq(schema.customKnowledgeEdges.targetRef, ref)))),
    db.delete(schema.customKnowledgeNodes).where(and(eq(schema.customKnowledgeNodes.id, id), eq(schema.customKnowledgeNodes.userId, user.id))),
  ]);
  revalidatePath("/library");
  redirect("/library?tab=mine");
}

/** Node references: lesson:<id>, concept:<id>, discipline:<id>, custom:<id>. */
async function validRef(userId: string, ref: string): Promise<boolean> {
  const [kind, ...rest] = ref.split(":");
  const id = rest.join(":");
  if (!id) return false;
  if (kind === "lesson") return Boolean(getLesson(id));
  if (kind === "concept") return Boolean(getConcept(id));
  if (kind === "discipline") return Boolean(getDiscipline(id));
  if (kind === "custom") {
    const n = await getDb().query.customKnowledgeNodes.findFirst({
      where: and(eq(schema.customKnowledgeNodes.id, id), eq(schema.customKnowledgeNodes.userId, userId)),
    });
    return Boolean(n);
  }
  return false;
}

export async function createEdge(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({
      sourceRef: z.string().max(260),
      targetRef: z.string().max(260),
      relation: z.enum(RELATION_TYPE_KEYS),
      note: optionalText(1000),
      returnTo: z.string().max(300).optional(),
    }),
    form,
  );
  if (v.sourceRef === v.targetRef) throw new Error("Cannot link a node to itself");
  if (!(await validRef(user.id, v.sourceRef)) || !(await validRef(user.id, v.targetRef))) throw new Error("Invalid node reference");
  await getDb().insert(schema.customKnowledgeEdges).values({
    id: newId(),
    userId: user.id,
    sourceRef: v.sourceRef,
    targetRef: v.targetRef,
    relation: v.relation,
    note: v.note,
  });
  revalidatePath("/map");
  revalidatePath("/library");
  if (v.returnTo?.startsWith("/") && !v.returnTo.startsWith("//")) redirect(v.returnTo);
}

export async function deleteEdge(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.customKnowledgeEdges).where(and(eq(schema.customKnowledgeEdges.id, id), eq(schema.customKnowledgeEdges.userId, user.id)));
  revalidatePath("/map");
  revalidatePath("/library");
}
