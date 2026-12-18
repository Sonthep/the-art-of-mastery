import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Dashboard "Skills to Practice" on the REAL curriculum handoff (no fixtures):
 * complete a lesson → it asks for practical evidence → fail a check → it asks for a retry → clean up.
 * Skipped when no handoff is committed.
 */
type Assessment = {
  assessmentKey: string;
  lessonId: string;
  kind: string;
  items: { itemKey: string; answerKey: string | null }[];
  readinessCriteria: { criterionKey: string; required: boolean }[];
};

function loadAssessments(): Assessment[] {
  const dir = join("docs", "learning-architecture", "curriculum", "assessments");
  try {
    return readdirSync(dir).flatMap((f) => JSON.parse(readFileSync(join(dir, f), "utf8").replace(/^﻿/, "")) as Assessment[]);
  } catch {
    return [];
  }
}

const APPLICATION = ["practice", "transfer", "reflection"];
const assessments = loadAssessments();
const checkable = (a: Assessment) => a.kind !== "diagnostic" && a.items.some((i) => i.answerKey);
const lessonId = [...new Set(assessments.map((a) => a.lessonId))]
  .filter((id) => assessments.some((a) => a.lessonId === id && checkable(a)) && assessments.some((a) => a.lessonId === id && APPLICATION.includes(a.kind)))
  .sort()
  .at(-1);
const own = assessments.filter((a) => a.lessonId === lessonId);
const retryOn = own.find(checkable);
const applyOn = own
  .filter((a) => APPLICATION.includes(a.kind))
  .sort((a, b) => APPLICATION.indexOf(a.kind) - APPLICATION.indexOf(b.kind) || a.assessmentKey.localeCompare(b.assessmentKey))[0];

test.describe.configure({ mode: "serial" });
test.skip(!lessonId || !retryOn || !applyOn, "no suitable assessments in the committed handoff");

async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

const assessUrl = (a: Assessment) => `/lessons/${a.lessonId}/assess/${encodeURIComponent(a.assessmentKey)}`;

async function deleteAll(page: Page, a: Assessment) {
  await go(page, assessUrl(a));
  for (let n = await page.getByRole("button", { name: "ลบ" }).count(); n > 0; n--) {
    await page.getByRole("button", { name: "ลบ" }).first().click();
    await expect(page.getByRole("button", { name: "ลบ" })).toHaveCount(n - 1);
  }
}

async function setCompleted(page: Page, completed: boolean) {
  await go(page, `/lessons/${lessonId}`);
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

async function reset(page: Page) {
  await setCompleted(page, false);
  for (const a of own) await deleteAll(page, a);
}

const card = (page: Page) =>
  page.getByRole("heading", { name: /Skills to Practice/ }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]");

test("completing a lesson asks for practice, and a failed check asks for a retry", async ({ page }) => {
  page.on("dialog", (d) => void d.accept());
  await reset(page);

  await go(page, "/dashboard");
  await expect(card(page)).toBeVisible();
  await expect(card(page).locator(`a[href^="/lessons/${lessonId}/"]`)).toHaveCount(0);

  // reading completion is not mastery: the lesson now asks for practical evidence
  await setCompleted(page, true);
  await go(page, "/dashboard");
  const apply = card(page).locator(`a[href="${assessUrl(applyOn!)}"]`);
  await expect(apply).toBeVisible();
  await expect(apply.getByText("ฝึกนำไปใช้")).toBeVisible();
  await expect(apply.getByText(/การอ่านจบยังไม่นับเป็นความเชี่ยวชาญ/)).toBeVisible();

  // a failed auto-checked attempt turns it into a retry of that assessment
  await go(page, assessUrl(retryOn!));
  for (const it of retryOn!.items) if (it.answerKey) await page.locator(`[name="item:${it.itemKey}"]`).fill("zz-wrong");
  await page.getByRole("button", { name: "บันทึกผลการประเมิน" }).click();
  await expect(page.getByRole("button", { name: "ลบ" })).toHaveCount(1);
  await go(page, "/dashboard");
  const retry = card(page).locator(`a[href="${assessUrl(retryOn!)}"]`);
  await expect(retry).toBeVisible();
  await expect(retry.getByText("ลองอีกครั้ง")).toBeVisible();
  await expect(card(page).locator(`a[href^="/lessons/${lessonId}/"]`)).toHaveCount(1);

  // the link opens the assessment
  await retry.click();
  await expect(page).toHaveURL(new RegExp(`/lessons/${lessonId}/assess/`));

  await reset(page);
});
