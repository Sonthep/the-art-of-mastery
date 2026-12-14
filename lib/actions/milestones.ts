"use server";

import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/lib/server/db";
import { optionalText, parseForm, text } from "@/lib/server/forms";
import { requireUser } from "@/lib/server/session";
import { isYmd } from "@/lib/utils/dates";
import { newId } from "@/lib/utils/id";

export async function createMilestone(form: FormData) {
  const user = await requireUser();
  const v = parseForm(
    z.object({ title: text(200), description: optionalText(2000), achievedOn: z.string().refine(isYmd) }),
    form,
  );
  await getDb().insert(schema.milestones).values({
    id: newId(),
    userId: user.id,
    title: v.title,
    description: v.description,
    milestoneType: "manual",
    achievedAt: `${v.achievedOn}T00:00:00.000Z`,
  });
  revalidatePath("/progress");
}

export async function deleteMilestone(form: FormData) {
  const user = await requireUser();
  const id = z.string().max(64).parse(form.get("id"));
  await getDb().delete(schema.milestones).where(and(eq(schema.milestones.id, id), eq(schema.milestones.userId, user.id)));
  revalidatePath("/progress");
}
