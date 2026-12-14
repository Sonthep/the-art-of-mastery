import { expect, test } from "@playwright/test";

test("draft filter retains its selection and opens a lesson on the last page", async ({ page }) => {
  await page.goto("/curriculum?status=draft");
  const pages = page.getByRole("navigation", { name: "หน้าผลการค้นหา" });
  await pages.getByRole("link").last().click();
  await expect(page).toHaveURL(/page=[2-9]\d*|page=1\d+/);
  await expect(page.getByLabel("สถานะเนื้อหา")).toHaveValue("draft");
  await page.locator('section a[href^="/lessons/"]').last().click();
  await expect(page.getByText(/ฉบับร่างสำหรับฝึกปฏิบัติ/)).toBeVisible();
  await expect(page.locator(".lesson-prose h2").first()).toBeVisible();
  await expect(page.locator(".lesson-prose")).toContainText("ลงมือฝึก");
});
