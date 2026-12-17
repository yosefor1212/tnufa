import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab, openFold } from "./helpers";

/* Stage 3 part 4: the item's documents folder (links, with who may see each). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("an item keeps links to documents", async ({ page }, info) => {
  const name = `מסמכים ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  await openTab(page, "פרטים ומטרה");
  await openFold(page, "מסמכים");

  await expect(async () => {
    await page.getByRole("button", { name: "הוספת מסמך" }).click();
    await expect(page.getByLabel("שם המסמך")).toBeVisible({ timeout: 2000 });
  }).toPass();
  await page.getByLabel("שם המסמך").fill("חוזה שותפות");
  await page.getByLabel(/^קישור/).fill("not a link");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("הכנס קישור תקין שמתחיל ב־https://")).toBeVisible();

  await page.getByLabel(/^קישור/).fill("https://example.com/contract");
  await page.getByLabel("מי רואה").selectOption("editors");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  const link = page.getByRole("link", { name: "פתיחת המסמך: חוזה שותפות" });
  await expect(link).toHaveAttribute("href", "https://example.com/contract");
  await expect(page.getByText("רק לעורכים")).toBeVisible();

  await page.getByRole("button", { name: "מחיקה: חוזה שותפות" }).click();
  await expect(link).toHaveCount(0);

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});

test("uploading a file: refuses a risky type and a huge file before anything is sent", async ({
  page,
}, info) => {
  const name = `קבצים ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  await openTab(page, "פרטים ומטרה");
  await openFold(page, "מסמכים");
  await expect(async () => {
    await page.getByRole("button", { name: "העלאת קובץ" }).click();
    await expect(page.getByLabel("הקובץ (עד 10 מ״ב)")).toBeVisible({ timeout: 2000 });
  }).toPass();
  const input = page.getByLabel("הקובץ (עד 10 מ״ב)");

  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("בחר קובץ להעלאה.")).toBeVisible();

  await input.setInputFiles({
    name: "x.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("MZ"),
  });
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText(/סוג הקובץ הזה לא נתמך/)).toBeVisible();

  await input.setInputFiles({
    name: "big.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.alloc(10 * 1024 * 1024 + 1),
  });
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText(/הקובץ גדול מדי/)).toBeVisible();
  await deleteOpenItem(page);
});
