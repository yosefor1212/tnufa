import { expect, test, type Page } from "@playwright/test";

/*
 * Note: Next.js keeps the previous page mounted but hidden (instant back
 * navigation), so locate by role (visible elements only), not by label/text.
 */

/**
 * Full flow against a real Supabase project. Runs only when a confirmed test
 * account is given: E2E_EMAIL and E2E_PASSWORD (never commit them).
 */
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.skip(!email || !password, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("אימייל").fill(email!);
  await page.getByLabel("סיסמה").fill(password!);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
}

test("wrong password shows a Hebrew error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("אימייל").fill(email!);
  await page.getByLabel("סיסמה").fill("wrong-password-123");
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page.getByText("האימייל או הסיסמה לא נכונים")).toBeVisible();
});

test("idea lifecycle: create, stage, type, pause, notes, archive, history", async ({
  page,
}, info) => {
  const name = `בדיקה ${info.project.name} ${Date.now()}`;
  await login(page);

  // create
  await page.goto("/items");
  await page
    .getByRole("button", { name: /פריט חדש|הוספת הרעיון הראשון/ })
    .first()
    .click();
  await page.getByRole("textbox", { name: "שם", exact: true }).fill(name);
  await page.getByRole("textbox", { name: "תיאור קצר" }).fill("תיאור לבדיקה");
  await page.getByRole("button", { name: "יצירה" }).click();
  await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(page.getByText("שלב: רעיון").first()).toBeVisible();

  // stage + type (saved immediately)
  await page.getByRole("combobox", { name: "שלב", exact: true }).selectOption("validating");
  await expect(page.getByText('שינוי שלב: מ"רעיון" ל"בבדיקה"')).toBeVisible();
  await page.getByRole("combobox", { name: "סוג", exact: true }).selectOption("business");
  await expect(page.getByText('שינוי סוג: מ"רעיון" ל"עסק"')).toBeVisible();

  // pause and resume back to the same stage
  await page.getByRole("button", { name: "השהיה" }).click();
  await expect(page.getByText('הפריט מושהה. בהחזרה הוא יחזור לשלב "בבדיקה".')).toBeVisible();
  await page.getByRole("button", { name: "החזרה מהשהיה" }).click();
  await expect(page.getByText('החזרה מהשהיה לשלב "בבדיקה"')).toBeVisible();
  await expect(page.getByText("שלב: בבדיקה").first()).toBeVisible();

  // notes with a link
  await page.getByRole("button", { name: "עריכה" }).click();
  await page.getByRole("textbox", { name: "הערות" }).fill("ספק: https://example.com/supplier");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByRole("link", { name: "https://example.com/supplier" })).toBeVisible();

  // archive: gone from main list, visible in archive, restore
  await page.getByRole("button", { name: "העברה לארכיון" }).click();
  await expect(page.getByText("הפריט בארכיון.")).toBeVisible();
  await page.goto("/items");
  await expect(page.getByRole("heading", { name, level: 2 })).toHaveCount(0);
  await page.goto("/items?view=archive");
  await page.getByRole("heading", { name, level: 2 }).click();
  await page.getByRole("button", { name: "שחזור מהארכיון" }).click();
  await expect(page.getByText("שחזור מהארכיון").first()).toBeVisible();

  // history survives a reload (data saved on the server)
  await page.reload();
  for (const line of [
    "יצירת הרעיון",
    "העברה לארכיון",
    "עדכון תיאור או הערות",
    'השהיה (בשלב "בבדיקה")',
  ]) {
    await expect(page.getByRole("listitem").getByText(line, { exact: true })).toBeVisible();
  }

  // search finds it (final-letter insensitive) and the item can be deleted
  await page.goto(`/items?q=${encodeURIComponent("בדיקה")}`);
  await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  await page.getByRole("heading", { name, level: 2 }).click();
  await page.getByRole("button", { name: "מחיקת הפריט" }).click();
  await page.getByRole("button", { name: "כן, למחוק לצמיתות" }).click();
  await expect(page).toHaveURL(/\/items$/);
  await expect(page.getByRole("heading", { name, level: 2 })).toHaveCount(0);
});

test("settings are saved", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  await page.getByLabel('סף "תקוע" (ימים)').fill("15");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('סף "תקוע" (ימים)')).toHaveValue("15");
  await page.getByLabel('סף "תקוע" (ימים)').fill("14");
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
});
