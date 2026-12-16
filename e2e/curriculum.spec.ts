import { expect, test } from "@playwright/test";

test("published filter includes the full curriculum and opens the last lesson", async ({ page }) => {
  await page.goto("/curriculum?status=published");
  await expect(page.getByText("พบ 435 บทเรียน", { exact: true })).toBeVisible();
  const pages = page.getByRole("navigation", { name: "หน้าผลการค้นหา" });
  await pages.getByRole("link").last().click();
  await expect(page).toHaveURL(/page=[2-9]\d*|page=1\d+/);
  await expect(page.getByLabel("สถานะเนื้อหา")).toHaveValue("published");
  await page.locator('section a[href^="/lessons/"]').last().click();
  await expect(page.getByText(/ฉบับร่างสำหรับฝึกปฏิบัติ/)).toHaveCount(0);
  await expect(page.locator(".lesson-prose h2")).toHaveCount(22);
  await expect(page.locator(".lesson-prose")).toContainText("กรณีศึกษา");
});
