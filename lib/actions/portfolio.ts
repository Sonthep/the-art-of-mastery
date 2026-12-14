"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDiscipline } from "@/lib/content/registry";
import { PORTFOLIO_CATEGORY_KEYS } from "@/lib/domain/constants";
import { getDb, schema } from "@/lib/server/db";
import { nowIso, optionalInt, optionalText, parseForm, tagsField, text } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { newId } from "@/lib/utils/id";

const disciplineRef = z
  .string()
  .max(100)
  .optional()
  .transform((v) => v || null)
  .refine((v) => v === null || Boolean(getDiscipline(v)), "Unknown discipline");

export async function createPortfolioItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({
      category: z.enum(PORTFOLIO_CATEGORY_KEYS),
      title: text(200),
      description: optionalText(5000),
      disciplineId: disciplineRef,
      tags: tagsField,
      content: z.string().max(200_000).default(""),
    }),
    form,
  );
  const id = newId();
  const db = getDb();
  await db.batch([
    db.insert(schema.portfolioItems).values({
      id,
      userId: user.id,
      category: v.category,
      title: v.title,
      description: v.description,
      disciplineId: v.disciplineId,
      tags: v.tags,
      currentVersion: 1,
    }),
    db.insert(schema.portfolioVersions).values({
      id: newId(),
      itemId: id,
      userId: user.id,
      versionNumber: 1,
      content: v.content,
      changeNote: "เวอร์ชันแรก",
    }),
  ]);
  revalidatePath("/portfolio");
  redirect(`/portfolio/${id}`);
}

async function ownedItem(userId: string, id: string) {
  const item = await getDb().query.portfolioItems.findFirst({
    where: and(eq(schema.portfolioItems.id, id), eq(schema.portfolioItems.userId, userId)),
  });
  if (!item) throw new Error("Item not found");
  return item;
}

export async function addPortfolioVersion(form: FormData) {
  const user = await requireUser();
  const v = parseForm(z.object({ itemId: z.string().max(64), content: z.string().max(200_000), changeNote: optionalText(1000) }), form);
  const item = await ownedItem(user.id, v.itemId);
  const next = item.currentVersion + 1;
  const db = getDb();
  await db.batch([
    db.insert(schema.portfolioVersions).values({
      id: newId(),
      itemId: item.id,
      userId: user.id,
      versionNumber: next,
      content: v.content,
      changeNote: v.changeNote,
    }),
    db.update(schema.portfolioItems).set({ currentVersion: next, updatedAt: nowIso() }).where(eq(schema.portfolioItems.id, item.id)),
  ]);
  revalidatePath(`/portfolio/${item.id}`);
  revalidatePath("/portfolio");
  redirect(`/portfolio/${item.id}`);
}

export async function updatePortfolioItem(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({
      id: z.string().max(64),
      title: text(200),
      description: optionalText(5000),
      status: z.enum(["in_progress", "finished", "archived"]),
      disciplineId: disciplineRef,
      selfScore: optionalInt(1, 5),
      selfAssessment: optionalText(),
      notes: optionalText(),
      tags: tagsField,
    }),
    form,
  );
  const item = await ownedItem(user.id, v.id);
  const { id: _id, ...fields } = v;
  void _id;
  await getDb().update(schema.portfolioItems).set({ ...fields, updatedAt: nowIso() }).where(eq(schema.portfolioItems.id, item.id));
  revalidatePath(`/portfolio/${item.id}`);
  revalidatePath("/portfolio");
}

export async function deletePortfolioItem(form: FormData) {
  const user = await requireUser();
  const item = await ownedItem(user.id, z.string().max(64).parse(form.get("id")));
  await getDb().delete(schema.portfolioItems).where(eq(schema.portfolioItems.id, item.id));
  revalidatePath("/portfolio");
  redirect("/portfolio");
}
