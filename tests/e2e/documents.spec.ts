import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab } from "./helpers";

/* Stage 3 part 4: the item's documents folder (links, with who may see each). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("an item keeps links to documents", async ({ page }, info) => {
  const name = `מסמכים ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  await openTab(page, "פרטים ומטרה");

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
