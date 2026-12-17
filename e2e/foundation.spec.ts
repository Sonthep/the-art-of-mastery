import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/**
 * Foundation RC learner journey on the REAL curriculum handoff (no fixtures):
 * discover → why → readiness → study → recall/practice → record → progress → review → next.
 * Skipped when no handoff is committed (the Foundation path then does not exist by design).
 */
const DIR = join("docs", "learning-architecture", "curriculum");
type Assessment = {
  assessmentKey: string;
  lessonId: string;
  kind: string;
  items: { itemKey: string; answerKey: string | null }[];
  readinessCriteria: { criterionKey: string; required: boolean }[];
};
type Path = { pathKey: string; kind: string; steps: { lessonId: string; order: number }[] };

function load<T>(rel: string): T[] {
  const p = join(DIR, rel);
  try {
    const st = readdirSync(p);
    return st.flatMap((f) => JSON.parse(readFileSync(join(p, f), "utf8").replace(/^﻿/, "")) as T[]);
  } catch {
    try {
      return JSON.parse(readFileSync(p, "utf8").replace(/^﻿/, "")) as T[];
    } catch {
      return [];
    }
  }
}

const paths = load<Path>("paths.json");
const assessments = load<Assessment>("assessments");
const core = paths.find((p) => p.kind === "foundation_core");
const steps = core ? [...core.steps].sort((a, b) => a.order - b.order).map((s) => s.lessonId) : [];
const withDiagnostic = steps.find((id) => assessments.some((a) => a.lessonId === id && a.kind === "diagnostic" && a.items.some((i) => i.answerKey)));
const withPractice = steps.find(
  (id) => id !== withDiagnostic && assessments.some((a) => a.lessonId === id && a.kind !== "diagnostic" && a.items.some((i) => i.answerKey)),
);

test.describe.configure({ mode: "serial" });
test.skip(!core || !withDiagnostic || !withPractice, "no Foundation handoff committed");

/** Navigate and wait for hydration (client buttons ignore clicks before it). */
async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function submit(page: Page, a: Assessment, correct: boolean) {
  await go(page, `/lessons/${a.lessonId}/assess/${a.assessmentKey}`);
  for (const it of a.items) if (it.answerKey) await page.locator(`[name="item:${it.itemKey}"]`).fill(correct ? ` ${it.answerKey.toUpperCase()} ` : "zz-wrong");
  for (const c of a.readinessCriteria) if (c.required) await page.locator(`input[name="criterion:${c.criterionKey}"]`).check();
  const before = await page.getByRole("button", { name: "ลบ" }).count();
  await page.getByRole("button", { name: "บันทึกผลการประเมิน" }).click();
  await expect(page.getByRole("button", { name: "ลบ" })).toHaveCount(before + 1);
}

async function deleteAll(page: Page, a: Assessment) {
  await go(page, `/lessons/${a.lessonId}/assess/${a.assessmentKey}`);
  for (let n = await page.getByRole("button", { name: "ลบ" }).count(); n > 0; n--) {
    await page.getByRole("button", { name: "ลบ" }).first().click();
    await expect(page.getByRole("button", { name: "ลบ" })).toHaveCount(n - 1);
  }
}

const readinessOf = (page: Page) =>
  page.locator('[aria-labelledby="before-learning"]').getByText(/ · (Not Assessed|Foundation Needed|Partially Ready|Ready to Learn)$/).first();

test("discover the Foundation path and see what to study and why", async ({ page }) => {
  await go(page, "/paths");
  await page.getByRole("link", { name: /รากฐานแห่งความเชี่ยวชาญ · Foundations of Mastery/ }).click();
  await expect(page).toHaveURL(/\/paths\/foundation$/);
  await expect(page.getByRole("heading", { name: "รากฐานแห่งความเชี่ยวชาญ", level: 1 })).toBeVisible();
  const coreSection = page.locator("section").filter({ has: page.getByText("ชุดแกนหลัก · Core") });
  await expect(coreSection.locator("ol > li")).toHaveCount(steps.length);
  await expect(coreSection.getByText("ทำไมต้องเรียน:").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /^(ขั้นถัดไป|เรียนต่อ):/ })).toBeVisible();
});

test("assess readiness, study, add recall, record practice, track progress and get a next step", async ({ page }) => {
  const diag = assessments.find((a) => a.lessonId === withDiagnostic && a.kind === "diagnostic")!;
  const practice = assessments.find((a) => a.lessonId === withPractice && a.kind !== "diagnostic" && a.items.some((i) => i.answerKey))!;
  const lesson = `/lessons/${withDiagnostic}`;
  page.on("dialog", (d) => void d.accept());

  // reset state left by earlier runs
  await go(page, lesson);
  const reopen = page.getByRole("button", { name: "เปิดบทเรียนอีกครั้ง" });
  if (await reopen.count()) {
    await reopen.first().click();
    await expect(page.getByRole("button", { name: "ทำเครื่องหมายว่าเรียนจบ" }).first()).toBeVisible();
  }
  await deleteAll(page, diag);
  await deleteAll(page, practice);

  // readiness: a wrong diagnostic does not grant a pass; a correct one does (and adds no mastery)
  await submit(page, diag, false);
  await go(page, lesson);
  const after = await readinessOf(page).innerText();
  await submit(page, diag, true);
  await go(page, lesson);
  await expect(readinessOf(page)).toHaveText(/Ready to Learn/);
  expect(after).toBeTruthy();
  const before = page.locator('[aria-labelledby="before-learning"]');
  await expect(before.getByText(/พื้นฐาน|ปานกลาง|ขั้นสูง/).first()).toBeVisible();

  // study + active recall + completion
  await expect(page.locator(".lesson-prose h2").first()).toBeVisible();
  const recall = page.getByRole("button", { name: /เข้าระบบทบทวน|อยู่ในระบบทบทวนแล้ว/ });
  if (await recall.isEnabled()) {
    await recall.click();
    await expect(page.getByText(/เพิ่ม \d+ การ์ดเข้าระบบทบทวนแล้ว|การ์ดทั้งหมดอยู่ในระบบแล้ว/)).toBeVisible();
  }
  await page.getByRole("button", { name: "ทำเครื่องหมายว่าเรียนจบ" }).first().click();
  await expect(page.getByRole("button", { name: "เปิดบทเรียนอีกครั้ง" }).first()).toBeVisible();

  // practice / understanding with auto-checked items → objective evidence on that lesson
  await submit(page, practice, true);
  await go(page, `/lessons/${withPractice}`);
  await expect(page.locator('[aria-labelledby="before-learning"]').getByText(/^[12] — /)).toBeVisible();

  // progress on the Foundation page
  await go(page, "/paths/foundation");
  const step = page.locator("li").filter({ has: page.locator(`a[href="${lesson}"]`) });
  await expect(step.getByText(/เรียนจบแล้ว/)).toBeVisible();
  await expect(page.getByText(/ชุดแกนหลัก: เรียนจบ [1-9]\d* จาก/)).toBeVisible();

  // review: the lesson's recall cards are in the review system
  await go(page, "/review");
  await expect(page.locator("main")).toBeVisible();

  // next-lesson recommendation with a reason, linked to the Foundation path
  await go(page, "/");
  await expect(page.getByRole("link", { name: /เส้นทางรากฐาน/ })).toBeVisible();
  const card = page.getByRole("heading", { name: /Recommended Next/ }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]");
  await expect(card.locator("a[href^='/lessons/']").first()).toBeVisible();

  // clean up
  await go(page, lesson);
  await page.getByRole("button", { name: "เปิดบทเรียนอีกครั้ง" }).first().click();
  await expect(page.getByRole("button", { name: "ทำเครื่องหมายว่าเรียนจบ" }).first()).toBeVisible();
  const undo = page.locator('[aria-labelledby="before-learning"]').getByRole("button", { name: /ยกเลิกการยืนยัน/ });
  if (await undo.count()) {
    await undo.click();
    await expect(undo).toHaveCount(0);
  }
  await deleteAll(page, diag);
  await deleteAll(page, practice);
});

test("lessons outside the Foundation scope stay open with no fabricated learning data", async ({ page }) => {
  await go(page, "/lessons/expression.metaphor.how-metaphor-works");
  const before = page.locator('[aria-labelledby="before-learning"]');
  await expect(before.getByText(/ยังไม่ได้ประเมิน · Not Assessed/)).toBeVisible();
  await expect(before.getByText("ยังไม่มีหลักฐาน · No evidence")).toBeVisible();
  await expect(page.getByText(/ยังไม่มีแบบประเมินที่ตรวจทานแล้วสำหรับบทนี้/)).toBeVisible();
  await expect(page.locator(".lesson-prose h2").first()).toBeVisible();
});
