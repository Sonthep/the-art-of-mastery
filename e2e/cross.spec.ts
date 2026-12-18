import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Dashboard "Cross-disciplinary Application" on the REAL curriculum handoff (no fixtures):
 * complete one lesson of an integration exercise → the exercise appears with its preparation,
 * and a reviewed cross-discipline link from that lesson appears → clean up.
 * Skipped when the handoff has no suitable lesson.
 */
const DIR = join("docs", "learning-architecture", "curriculum");
type Exercise = { exerciseKey: string; lessonIds: string[]; reviewStatus: string };
type Rel = { sourceLessonId: string; targetLessonId: string; type: string; reviewStatus: string };

const read = <T,>(p: string): T => JSON.parse(readFileSync(p, "utf8").replace(/^﻿/, "")) as T;
function load(): { exercises: Exercise[]; rels: Rel[] } {
  try {
    return {
      exercises: read<Exercise[]>(join(DIR, "integration-exercises.json")).filter((e) => e.reviewStatus === "reviewed"),
      rels: readdirSync(join(DIR, "relationships")).flatMap((f) => read<Rel[]>(join(DIR, "relationships", f))),
    };
  } catch {
    return { exercises: [], rels: [] };
  }
}

const { exercises, rels } = load();
const discipline = (id: string) => id.split(".")[0];
/** Cross-discipline targets reachable from a lesson under the app's rules. */
const linksFrom = (id: string) =>
  rels
    .filter((r) => r.reviewStatus === "reviewed")
    .flatMap((r) =>
      r.type === "cross_disciplinary_connection"
        ? r.sourceLessonId === id ? [r.targetLessonId] : r.targetLessonId === id ? [r.sourceLessonId] : []
        : r.type === "practical_application" && r.sourceLessonId === id ? [r.targetLessonId] : [],
    )
    .filter((to) => discipline(to) !== discipline(id));
// a lesson used by exactly one exercise, with at least one cross-discipline link
const lessonId = [...new Set(exercises.flatMap((e) => e.lessonIds))]
  .filter((id) => exercises.filter((e) => e.lessonIds.includes(id)).length === 1 && linksFrom(id).length > 0)
  .sort()[0];
const exercise = exercises.find((e) => lessonId && e.lessonIds.includes(lessonId));

test.describe.configure({ mode: "serial" });
test.skip(!lessonId || !exercise, "no suitable lesson in the committed handoff");

async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function setCompleted(page: Page, id: string, completed: boolean) {
  await go(page, `/lessons/${id}`);
  const reopen = page.getByRole("button", { name: "เปิดบทเรียนอีกครั้ง" });
  const finish = page.getByRole("button", { name: "ทำเครื่องหมายว่าเรียนจบ" });
  if (completed && (await finish.count())) {
    await finish.first().click();
    await expect(reopen.first()).toBeVisible();
  } else if (!completed && (await reopen.count())) {
    await reopen.first().click();
    await expect(finish.first()).toBeVisible();
  }
}

const card = (page: Page) =>
  page.getByRole("heading", { name: /Cross-disciplinary/ }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]");
const exerciseHref = () => `/integration/${encodeURIComponent(exercise!.exerciseKey)}`;

test("completing a lesson surfaces its integration exercise and a cross-discipline link", async ({ page }) => {
  for (const id of exercise!.lessonIds) await setCompleted(page, id, false);

  await go(page, "/dashboard");
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator(`a[href="${exerciseHref()}"]`)).toHaveCount(0);

  await setCompleted(page, lessonId!, true);
  await go(page, "/dashboard");
  const ex = card(page).locator(`a[href="${exerciseHref()}"]`);
  await expect(ex).toBeVisible();
  await expect(ex.getByText("กำลังเตรียม")).toBeVisible();
  await expect(ex.getByText(`1/${exercise!.lessonIds.length}`, { exact: true })).toBeVisible();
  await expect(ex.getByText(/ยังขาด/)).toBeVisible();

  const targets = linksFrom(lessonId!).map((to) => `a[href="/lessons/${to}"]`).join(", ");
  const link = card(page).locator(targets).first();
  await expect(link).toBeVisible();
  await expect(link.getByText(/ต่อจาก/)).toBeVisible();

  await ex.click();
  await expect(page).toHaveURL(new RegExp(`/integration/`));

  await setCompleted(page, lessonId!, false);
  await go(page, "/dashboard");
  await expect(card(page).locator(`a[href="${exerciseHref()}"]`)).toHaveCount(0);
});
