import { expect, test, type Page } from "@playwright/test";

/** Navigate and wait for hydration (client buttons ignore clicks before it). */
async function go(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}


// D1 rejects LIKE patterns over 50 bytes ("LIKE or GLOB pattern too complex").
test("journal search accepts a long Thai query and literal % / _ characters", async ({ page }) => {
  const q = "การฝึกฝนอย่างตั้งใจและการทบทวนแบบเว้นระยะช่วยให้จำได้นานขึ้น";
  await go(page, `/journal?q=${encodeURIComponent(q)}`);
  await expect(page.getByText("เกิดข้อผิดพลาด")).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
  await go(page, `/journal?q=${encodeURIComponent("100%_done")}`);
  await expect(page.getByText("เกิดข้อผิดพลาด")).toHaveCount(0);
});

test("a long-id lesson still renders after its recall cards are added", async ({ page }) => {
  const lesson = "/lessons/learning.active-recall.active-recall-and-the-testing-effect"; // id > 48 bytes
  await go(page, lesson);
  const add = page.getByRole("button", { name: /เข้าระบบทบทวน|อยู่ในระบบทบทวนแล้ว/ });
  if (await add.isEnabled()) {
    await add.click();
    await expect(page.getByText(/เพิ่ม \d+ การ์ดเข้าระบบทบทวนแล้ว|การ์ดทั้งหมดอยู่ในระบบแล้ว/)).toBeVisible();
  }
  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByText("เกิดข้อผิดพลาด")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /อยู่ในระบบทบทวนแล้ว/ })).toBeVisible();
});
