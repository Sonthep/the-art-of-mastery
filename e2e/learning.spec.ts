import { expect, test } from "@playwright/test";

// Lesson with an existing frontmatter prerequisite (shown as guidance, never as a lock).
const LESSON = "/lessons/expression.metaphor.how-metaphor-works";

test("lesson page shows Before/After Learning panels without locking the lesson", async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByText("ก่อนเริ่มเรียน · Before Learning")).toBeVisible();
  await expect(page.getByText(/ยังไม่ได้ประเมิน · Not Assessed|พร้อมเรียน · Ready to Learn/).first()).toBeVisible();
  // The original body is still rendered in full.
  await expect(page.locator(".lesson-prose h2").first()).toBeVisible();
  await expect(page.getByText("หลังเรียน · After Learning")).toBeVisible();
  await expect(page.getByText("การอ่านจบไม่เพิ่มระดับ", { exact: false })).toBeVisible();
});

test("a lesson can be set as a goal and drives a reasoned recommendation", async ({ page }) => {
  await page.goto(LESSON);
  const before = page.locator('[aria-labelledby="before-learning"]');
  const remove = before.getByRole("button", { name: /นำออกจากเป้าหมาย/ });
  if (await remove.count()) {
    await remove.click();
    await expect(before.getByRole("button", { name: /ตั้งเป็นเป้าหมาย/ })).toBeVisible();
  }
  await before.getByRole("button", { name: /ตั้งเป็นเป้าหมาย/ }).click();
  await expect(before.getByRole("button", { name: /นำออกจากเป้าหมาย/ })).toBeVisible();

  await page.goto("/paths/roadmap?view=list");
  await expect(page.getByText("อุปลักษณ์ทำงานอย่างไร").first()).toBeVisible();

  await page.goto("/");
  const card = page.getByRole("heading", { name: /Recommended Next/ }).locator("xpath=ancestor::div[contains(@class,'rounded')][1]");
  await expect(card).toBeVisible();

  // clean up
  await page.goto(LESSON);
  await page.locator('[aria-labelledby="before-learning"]').getByRole("button", { name: /นำออกจากเป้าหมาย/ }).click();
  await expect(page.locator('[aria-labelledby="before-learning"]').getByRole("button", { name: /ตั้งเป็นเป้าหมาย/ })).toBeVisible();
});

test("roadmap offers Roadmap, Skill Tree, List and Dependency views", async ({ page }) => {
  await page.goto("/paths/roadmap");
  await expect(page.getByRole("heading", { name: "แผนที่การเรียน" })).toBeVisible();
  await expect(page.getByText(/Phase 1 — Foundation/)).toBeVisible();
  await expect(page.getByText(/Phase 6 — Integration & Augmentation/)).toBeVisible();

  await page.getByRole("navigation", { name: "มุมมองแผนที่การเรียน" }).getByRole("link", { name: "Skill Tree" }).click();
  await expect(page).toHaveURL(/view=tree/);
  await page.getByRole("link", { name: /ศาสตร์แห่งการประพันธ์และการถ่ายทอด/ }).click();
  await expect(page).toHaveURL(/d=expression/);
  await expect(page.getByRole("link", { name: "อุปลักษณ์ทำงานอย่างไร" })).toBeVisible();

  await page.getByRole("navigation", { name: "มุมมองแผนที่การเรียน" }).getByRole("link", { name: "List" }).click();
  await expect(page.getByText(/ลำดับที่แนะนำ/)).toBeVisible();

  await page.goto("/paths/roadmap?view=dependency&focus=expression.metaphor.how-metaphor-works");
  await expect(page.getByText("ต้องเตรียมก่อน")).toBeVisible();
  await expect(page.getByText("ต่อยอดไปสู่")).toBeVisible();
});

test("knowledge graph page states honestly when no curriculum graph is imported", async ({ page }) => {
  await page.goto("/map/knowledge");
  await expect(page.getByRole("heading", { name: "กราฟองค์ความรู้" })).toBeVisible();
  await expect(page.getByText(/ยังไม่มีข้อมูลกราฟองค์ความรู้|โหนด/).first()).toBeVisible();
});
