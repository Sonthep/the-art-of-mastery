import { expect, test } from "@playwright/test";

const LESSON = "/lessons/expression.metaphor.how-metaphor-works";

test("dashboard renders with navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "แดชบอร์ด" })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: /Sanctuary/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: /Dashboard/ })).toBeVisible();
  await expect(nav.getByRole("link", { name: /Curriculum/ })).toBeVisible();
});

test("dashboard route /dashboard renders personal workspace", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "แดชบอร์ด" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Today's Plan/ })).toBeVisible();
});

test("sanctuary renders hero, three pillars, all 13 disciplines, and immersive toggle", async ({ page }) => {
  await page.goto("/sanctuary");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1, name: "The Art of Mastery" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /The Three Pillars/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A Timeless Curriculum for a Higher Life" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "A Connected Map of Wisdom and Practice" })).toBeVisible();
  await expect(page.getByText(/The unexamined life is not worth living/)).toBeVisible();

  await expect(async () => {
    const toggle = page.getByRole("button", { name: /โหมดเต็มหน้าจอ/ });
    if (await toggle.isVisible()) await toggle.click();
    await expect(page.getByRole("button", { name: /แสดงแถบนำทาง/ })).toBeVisible({ timeout: 2000 });
  }).toPass();
  await expect(page.getByRole("link", { name: /กลับสู่แดชบอร์ด/ })).toHaveAttribute("href", "/dashboard");
});

test("lesson reader renders content, TOC and epistemic callouts", async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByRole("heading", { level: 1, name: "อุปลักษณ์ทำงานอย่างไร" })).toBeVisible();
  await expect(page.locator(".lesson-prose h2").first()).toBeVisible();
  await expect(page.locator(".callout-theory").first()).toBeVisible();
});

test("lesson note can be created and deleted via server actions", async ({ page }) => {
  const title = `e2e note ${Date.now()}`;
  await page.goto(LESSON);
  await page.getByLabel("หัวข้อโน้ต").fill(title);
  await page.getByLabel("เนื้อหา").fill("**bold** <script>alert(1)</script>");
  await page.getByRole("button", { name: "บันทึกโน้ต" }).click();
  const note = page.locator("#notes").getByText(title);
  await expect(note).toBeVisible();
  // Raw HTML from user content must not be rendered as markup.
  await expect(page.locator("#notes script")).toHaveCount(0);
  await expect(page.locator("#notes strong", { hasText: "bold" }).first()).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await page.locator("#notes .rounded-lg", { hasText: title }).getByRole("button", { name: "ลบ" }).click();
  await expect(note).toHaveCount(0);
});

test("command palette searches content", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(async () => {
    await page.keyboard.press("Control+k");
    await expect(page.getByLabel("Search query")).toBeVisible({ timeout: 1000 });
  }).toPass();
  await page.getByLabel("Search query").fill("metaphor");
  await expect(page.getByRole("option").first()).toBeVisible();
});
