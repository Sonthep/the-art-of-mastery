import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Cross-disciplinary integration exercises on the REAL curriculum handoff (no fixtures):
 * discover → read the exercise → do it in an existing module (Journal) → record evidence
 * → see the level on the lessons → delete. Skipped when no handoff is committed.
 */
type Exercise = { exerciseKey: string; title: string; lessonIds: string[]; assessmentCriteria: string[]; reviewStatus: string };

function loadExercises(): Exercise[] {
  try {
    const raw = readFileSync(join("docs", "learning-architecture", "curriculum", "integration-exercises.json"), "utf8");
    return (JSON.parse(raw.replace(/^﻿/, "")) as Exercise[]).filter((e) => e.reviewStatus === "reviewed");
  } catch {
    return [];
  }
}

const exercises = loadExercises();
const exercise = exercises[0];

test.describe.configure({ mode: "serial" });
test.skip(!exercise, "no integration exercises in the committed handoff");

async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function attach(page: Page, title: string) {
  const value = await page.locator('select[name="artifact"] option', { hasText: title }).getAttribute("value");
  expect(value).toMatch(/^journal:/);
  await page.getByLabel("แนบผลงาน").selectOption(value!);
}

/** Deletes every saved submission of the exercise (each removes its rows on all lessons). */
async function deleteSubmissions(page: Page) {
  await go(page, exerciseUrl());
  for (let n = await page.getByRole("button", { name: "ลบ", exact: true }).count(); n > 0; n--) {
    await page.getByRole("button", { name: "ลบ", exact: true }).first().click();
    await expect(page.getByRole("button", { name: "ลบ", exact: true })).toHaveCount(n - 1);
  }
}

const exerciseUrl = () => `/integration/${encodeURIComponent(exercise!.exerciseKey)}`;
const evidenceLevel = (page: Page) =>
  page.locator('[aria-labelledby="after-learning"]').getByText("ระดับจากหลักฐาน (ตรวจอัตโนมัติ/แนบผลงาน)").locator("xpath=following-sibling::p[1]");

test("discover integration exercises from the navigation and a lesson", async ({ page }) => {
  await go(page, "/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /แบบฝึกบูรณาการ/ }).click();
  await expect(page.getByRole("heading", { name: "แบบฝึกบูรณาการข้ามศาสตร์", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /^เปิดแบบฝึก / })).toHaveCount(exercises.length);

  await go(page, `/lessons/${exercise!.lessonIds[0]}`);
  const panel = page.locator('[aria-labelledby="after-learning"]');
  await expect(panel.getByText("ใช้ในแบบฝึกบูรณาการ · Integration Exercises")).toBeVisible();
  await panel.getByRole("link", { name: new RegExp(exercise!.title.slice(0, 20).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) }).click();
  await expect(page.getByRole("heading", { name: exercise!.title, level: 1 })).toBeVisible();
});

test("record evidence linked to a journal entry, see it on the lessons, then delete it", async ({ page }) => {
  page.on("dialog", (d) => void d.accept());
  const ex = exercise!;
  const lessonId = ex.lessonIds[0]!;
  const journalTitle = `e2e integration ${Date.now()}`;

  // 1. Do the work in an existing module: a journal entry.
  await go(page, "/journal/new");
  await page.getByLabel("หัวข้อ").fill(journalTitle);
  await page.getByLabel("เนื้อหา (Markdown)").fill("บันทึกผลการทดลองจริง 7 วัน");
  await page.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(page.getByRole("heading", { name: journalTitle })).toBeVisible();

  // 2. The exercise page explains scenario, steps and lessons. Start clean: an earlier
  //    interrupted run may have left submissions behind.
  await deleteSubmissions(page);
  await expect(page.getByText("สถานการณ์ · Scenario")).toBeVisible();
  await expect(page.locator("ol.list-decimal > li")).not.toHaveCount(0);
  for (const id of ex.lessonIds) await expect(page.locator(`a[href="/lessons/${id}"]`)).toBeVisible();
  await go(page, `/lessons/${lessonId}`);
  const before = (await evidenceLevel(page).innerText()).trim();

  // 3. Partial criteria: saved as progress, no level.
  await go(page, exerciseUrl());
  await page.locator('input[name="criterion:0"]').check();
  await attach(page, journalTitle);
  await page.getByRole("button", { name: "บันทึกผล", exact: true }).click();
  await expect(page.getByText(`ยืนยันเกณฑ์ได้ 1/${ex.assessmentCriteria.length} ข้อ`)).toBeVisible();
  await go(page, `/lessons/${lessonId}`);
  await expect(evidenceLevel(page)).toHaveText(before);

  // 4. All criteria + artifact: linked evidence at the chosen level, on every lesson.
  await go(page, exerciseUrl());
  for (let i = 0; i < ex.assessmentCriteria.length; i++) await page.locator(`input[name="criterion:${i}"]`).check();
  await attach(page, journalTitle);
  await page.getByLabel("ระดับที่ประเมินตนเอง").selectOption("5");
  await page.getByRole("button", { name: "บันทึกผล", exact: true }).click();
  await expect(page.getByText(/ประเมินตนเองที่ระดับ 5 พร้อมแนบผลงาน/)).toBeVisible();
  await expect(page.getByRole("link", { name: journalTitle })).toHaveCount(2); // both submissions link the entry
  for (const id of ex.lessonIds) {
    await go(page, `/lessons/${id}`);
    await expect(evidenceLevel(page)).toHaveText(/^5 — บูรณาการ/);
  }
  await go(page, "/integration");
  await expect(page.getByText(/มีหลักฐาน: 5 — บูรณาการ/).first()).toBeVisible();

  // 5. Clean up: delete both submissions, then the journal entry.
  await deleteSubmissions(page);
  await go(page, `/lessons/${lessonId}`);
  await expect(evidenceLevel(page)).toHaveText(before);

  await go(page, "/journal");
  await page.getByRole("link", { name: journalTitle }).click();
  await page.getByRole("button", { name: "ลบบันทึก" }).click();
  await page.waitForURL(/\/journal$/);
});

test("an unknown exercise is a 404, not an empty page", async ({ page }) => {
  const res = await page.goto("/integration/int.does-not-exist");
  expect(res?.status()).toBe(404);
});
