import { expect, test } from "@playwright/test";

const PASSWORD = "e2e-test-password-not-real"; // matches scripts/e2e-auth-server.ts

test("password sign-in, deep-link return, and sign-out in a real browser", async ({ page }) => {
  // Signed out: any page redirects to /login and keeps where we were going.
  await page.goto("/curriculum");
  await expect(page).toHaveURL(/\/login\?next=%2Fcurriculum$/);
  await expect(page.getByRole("button", { name: "เข้าสู่ระบบ" })).toBeVisible();

  // Wrong password: stays on the login page with an error (not a CSRF rejection).
  await page.getByLabel("รหัสผ่าน").fill("wrong-password-123");
  await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
  await expect(page.getByRole("alert")).toHaveText("รหัสผ่านไม่ถูกต้อง");

  // Correct password: back to the page we asked for.
  await page.getByLabel("รหัสผ่าน").fill(PASSWORD);
  await page.getByRole("button", { name: "เข้าสู่ระบบ" }).click();
  await expect(page).toHaveURL(/\/curriculum$/);

  // The session cookie is HttpOnly (not readable from page scripts).
  expect(await page.evaluate(() => document.cookie)).not.toContain("aom_session");

  // Sign out from the sidebar, then the app is closed again.
  await page.getByRole("button", { name: "Sign out" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login\?next=%2F$/);
});
