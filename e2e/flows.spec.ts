import { expect, test, type Page } from "@playwright/test";

// These flows write to the LOCAL D1 database (.wrangler/state). They clean up
// after themselves where possible; the backup test restores the same data it exported.

async function hydrated(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

function acceptDialogs(page: Page) {
  page.on("dialog", (d) => void d.accept());
}

test("planner: create from default template, add, complete and delete", async ({ page }) => {
  acceptDialogs(page);
  const date = "2031-01-06"; // isolated future date
  await hydrated(page, `/planner?date=${date}`);
  if (await page.getByRole("button", { name: "ลบแผนวันนี้" }).isVisible()) {
    await page.getByRole("button", { name: "ลบแผนวันนี้" }).click();
  }
  await page.getByRole("button", { name: "ใช้เทมเพลตนี้" }).click();
  // Default 60-minute template = 4 items.
  await expect(page.getByRole("button", { name: "ทำเครื่องหมายว่าเสร็จ" })).toHaveCount(4);

  await page.getByLabel("ชื่อรายการ").fill("e2e extra item");
  await page.getByRole("button", { name: "เพิ่มรายการ" }).click();
  await expect(page.getByText("e2e extra item")).toBeVisible();
  await expect(page.getByRole("button", { name: "ทำเครื่องหมายว่าเสร็จ" })).toHaveCount(5);

  await page.getByRole("button", { name: "ทำเครื่องหมายว่าเสร็จ" }).first().click();
  await expect(page.getByRole("button", { name: "ยกเลิกเครื่องหมายเสร็จ" })).toHaveCount(1);

  await page.getByRole("button", { name: "ลบแผนวันนี้" }).click();
  await expect(page.getByRole("button", { name: "ใช้เทมเพลตนี้" })).toBeVisible();
});

test("journal: create, view sanitized markdown, delete", async ({ page }) => {
  acceptDialogs(page);
  const title = `e2e journal ${Date.now()}`;
  await hydrated(page, "/journal/new");
  await page.getByLabel("หัวข้อ").fill(title);
  await page.getByLabel("เนื้อหา (Markdown)").fill("## Reflection\n\n- point *one*\n\n<img src=x onerror=alert(1)>");
  await page.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator(".user-prose em", { hasText: "one" })).toBeVisible();
  await expect(page.locator(".user-prose img")).toHaveCount(0);

  await page.getByRole("button", { name: "ลบบันทึก" }).click();
  await page.waitForURL(/\/journal$/);
  await expect(page.getByText(title)).toHaveCount(0);
});

test("review: create a card, reveal and rate it, then delete", async ({ page }) => {
  acceptDialogs(page);
  const prompt = `e2e card ${Date.now()}`;
  await hydrated(page, "/review?tab=manage");
  await page.locator("#prompt").fill(prompt);
  await page.locator("#answer").fill("e2e answer");
  await page.getByRole("button", { name: "เพิ่มการ์ด" }).click();
  await expect(page.getByText(prompt).first()).toBeVisible();

  // New cards are due today, so the session can review it.
  await hydrated(page, "/review");
  for (let i = 0; i < 50; i++) {
    if (!(await page.getByRole("button", { name: /เปิดดูคำตอบ/ }).isVisible())) break;
    const isMine = await page.getByText(prompt).isVisible();
    await page.getByRole("button", { name: /เปิดดูคำตอบ/ }).click();
    if (isMine) {
      await expect(page.getByText("e2e answer")).toBeVisible();
      await page.getByRole("button", { name: /จำได้/ }).click();
      break;
    }
    await page.keyboard.press("3");
  }

  await hydrated(page, "/review?tab=manage");
  const card = page.locator("details", { has: page.locator("summary", { hasText: prompt }) });
  await expect(card).toHaveCount(1);
  await card.locator("summary").click();
  await card.getByRole("button", { name: "ลบ", exact: true }).click();
  await expect(card).toHaveCount(0);
});

test("settings: saving shows a confirmation", async ({ page }) => {
  await hydrated(page, "/settings");
  await page.getByRole("button", { name: "บันทึกการตั้งค่า" }).click();
  await page.waitForURL(/saved=1/);
  await expect(page.getByText("บันทึกการตั้งค่าแล้ว")).toBeVisible();
});

test("backup: export, reject a bad file, validate and restore round-trip", async ({ page, request }) => {
  const before = await (await request.get("/api/export?format=json")).json();
  expect(before.format).toBe("the-art-of-mastery-backup");
  const countRows = (b: { tables: Record<string, unknown[]> }) =>
    Object.fromEntries(Object.entries(b.tables).map(([k, v]) => [k, v.length]));

  await hydrated(page, "/settings");
  const file = page.getByLabel("เลือกไฟล์สำรอง");

  await file.setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "nope" })) });
  await expect(page.getByText(/ไม่ถูกต้อง|ไม่สามารถ|ผิดพลาด|format/i).first()).toBeVisible();

  await file.setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(before)) });
  await expect(page.getByText(/ไฟล์ถูกต้อง/)).toBeVisible();
  const restore = page.getByRole("button", { name: "ลบข้อมูลปัจจุบันและกู้คืน" });
  await expect(restore).toBeDisabled();
  await page.getByLabel("ยืนยันการกู้คืน").fill("RESTORE");
  await expect(restore).toBeEnabled();
  await restore.click();
  await page.waitForURL((u) => u.pathname === "/", { timeout: 60_000 });

  const after = await (await request.get("/api/export?format=json")).json();
  expect(countRows(after)).toEqual(countRows(before));
});

test("cross-site form posts are rejected", async ({ request }) => {
  const res = await request.post("/settings", { headers: { origin: "https://evil.example.com" }, data: "x=1" });
  expect(res.status()).toBe(403);
});

test("training: start a session, finish it with minutes and observations, then delete it", async ({ page }) => {
  acceptDialogs(page);
  const title = `e2e session ${Date.now()}`;
  await hydrated(page, "/training");
  await page.locator("#title").fill(title);
  await page.getByRole("button", { name: "เริ่มฝึก" }).click();
  await page.waitForURL(/\/training\/session\//);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.locator("#minutes").fill("12");
  await page.locator("#observations").fill(`${title} observation`);
  await page.getByRole("button", { name: "บันทึกและจบเซสชัน" }).click();

  const row = page.locator("li", { has: page.getByText(title, { exact: true }) });
  await expect(row).toHaveCount(1);
  await expect(row.getByText(`${title} observation`)).toBeVisible();
  await expect(row.getByText(/12\s*นาที/)).toBeVisible();
  await row.getByRole("button", { name: "ลบ", exact: true }).click();
  await expect(row).toHaveCount(0);
});

test("mastery: level 3+ requires practical evidence; level 1 saves and deletes", async ({ page }) => {
  acceptDialogs(page);
  await hydrated(page, "/progress/mastery?discipline=expression");
  await page.locator("#level").selectOption("3");
  await page.locator("#selfAssessment").fill("e2e no evidence");
  await page.getByRole("button", { name: "บันทึกการประเมิน" }).click();
  await expect(page.getByText("เกิดข้อผิดพลาด")).toBeVisible();

  const note = `e2e mastery ${Date.now()}`;
  await hydrated(page, "/progress/mastery?discipline=expression");
  await page.locator("#level").selectOption("1");
  await page.locator("#selfAssessment").fill(note);
  await page.getByRole("button", { name: "บันทึกการประเมิน" }).click();
  const entry = page.locator("details", { hasText: note });
  await expect(entry).toHaveCount(1);
  await entry.locator("summary").click();
  await entry.getByRole("button", { name: "ลบ", exact: true }).click();
  await expect(entry).toHaveCount(0);
});

test("portfolio: create, add a version, delete", async ({ page }) => {
  acceptDialogs(page);
  const title = `e2e work ${Date.now()}`;
  await hydrated(page, "/portfolio");
  await page.locator("#title").fill(title);
  await page.locator("#content").fill("first draft");
  await page.getByRole("button", { name: "สร้างผลงาน" }).click();
  await page.waitForURL(/\/portfolio\/[^/?]+/);
  await page.getByLabel("เนื้อหา", { exact: true }).fill("second draft");
  await page.getByRole("button", { name: "บันทึกเป็น v2" }).click();
  await expect(page.getByRole("button", { name: "บันทึกเป็น v3" })).toBeVisible();
  await page.getByRole("button", { name: "ลบผลงาน" }).click();
  await page.waitForURL(/\/portfolio$/);
  await expect(page.getByText(title)).toHaveCount(0);
});

test("knowledge map renders all discipline nodes", async ({ page }) => {
  await hydrated(page, "/map");
  const nodes = page.locator(".react-flow__node");
  await expect(nodes.first()).toBeVisible({ timeout: 15_000 });
  const initial = await nodes.count();
  expect(initial).toBeGreaterThanOrEqual(13);
});
