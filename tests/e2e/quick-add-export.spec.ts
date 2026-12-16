import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 6 against a real Supabase project (acceptance tests 10 and 11):
 * quick add from any screen (idea, then a task for it) and the CSV export of
 * today's list. Runs only with E2E_EMAIL / E2E_PASSWORD.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });

test("quick add and CSV export", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const idea = `מהיר ${stamp}`;
  const task = `משימה מהירה ${stamp}`;
  await login(page);

  // quick add an idea from the reports screen with Enter
  await page.goto("/reports");
  const openQuickAdd = page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true });
  await openQuickAdd.click();
  const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
  await dialog.getByRole("textbox", { name: "מה הרעיון?" }).fill(idea);
  await dialog.getByRole("textbox", { name: "מה הרעיון?" }).press("Enter");
  const toast = page.getByRole("status").filter({ hasText: "הרעיון נשמר" });
  await expect(toast).toBeVisible();
  await expect(page).toHaveURL(/\/reports/);

  // quick add a task to that idea
  await openQuickAdd.click();
  await dialog.getByRole("tab", { name: "משימה", exact: true }).click();
  await dialog.getByRole("combobox", { name: "פריט" }).selectOption({ label: idea });
  await dialog.getByRole("textbox", { name: "משימה" }).fill(task);
  await dialog.getByRole("button", { name: "שמירה" }).click();
  const taskToast = page.getByRole("status").filter({ hasText: "המשימה נשמרה" });
  await expect(taskToast).toBeVisible();
  await taskToast.getByRole("link", { name: "לפתיחה" }).click();
  await expect(page.getByRole("heading", { name: idea, level: 1 })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: `סימון "${task}" כהושלמה` })).toBeVisible();

  // put it on today and export today's list as CSV
  await page.getByRole("button", { name: `הצעד הבא: לקבוע את "${task}"` }).click();
  await page.getByRole("button", { name: "הוסף להיום" }).click();
  await expect(page.getByText("נמצאת ברשימת היום")).toBeVisible();
  const itemUrl = page.url();

  await page.goto("/today");
  // 17ב, 17י: print and CSV sit in the small "פעולות נוספות" menu
  await page
    .locator("main summary")
    .filter({ hasText: "פעולות" })
    .filter({ visible: true })
    .click();
  await expect(page.getByRole("button", { name: "הדפסה / PDF" })).toBeVisible();
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "ייצוא ל־CSV" }).click();
  const download = await downloading;
  // Headless Chromium in CI renames non-Latin file names to "download", so check the header itself.
  const head = await page.request.get("/export/today");
  expect(decodeURIComponent(head.headers()["content-disposition"] ?? "")).toMatch(
    /attachment;.*filename\*=UTF-8''תנופה - היום - .+\.csv$/,
  );
  const bytes = await readFile((await download.path())!);
  expect([...bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const csv = bytes.toString("utf8");
  expect(csv).toContain("משימה,פריט");
  expect(csv).toContain(task);
  expect(csv).toContain(idea);

  // the report CSV (my report, this week) is valid UTF-8 with BOM too
  const report = await page.request.get("/export/report?period=week");
  expect(report.headers()["content-type"]).toContain("text/csv");
  const reportBytes = Buffer.from(await report.body());
  expect([...reportBytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  expect(reportBytes.toString("utf8")).toContain("משימה,הושלמה");

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
