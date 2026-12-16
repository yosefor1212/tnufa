import { expect, test, type Page } from "@playwright/test";
import { deleteOpenItem, hasAccount, login, openTab } from "./helpers";

/* 12ה: a new item from a built-in template; save an item as my template and use it. Needs 0028. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

async function createFrom(page: Page, name: string, template: string) {
  await page.goto("/items");
  await page
    .getByRole("button", { name: /פריט חדש|הוספת הרעיון הראשון/ })
    .first()
    .click();
  await page.getByRole("textbox", { name: "שם", exact: true }).fill(name);
  const picker = page.getByRole("combobox", { name: "התחלה מתבנית" });
  const value = await picker.locator("option", { hasText: template }).first().getAttribute("value");
  await picker.selectOption(value!);
  await page.getByRole("button", { name: "יצירה" }).click();
  await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

const task = (page: Page, title: string) =>
  page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` });

test("templates: built-in, save as mine, use and delete it", async ({ page }, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")}${Date.now()}`;
  await login(page);

  await createFrom(page, `השקה ${stamp}`, "השקת מוצר דיגיטלי");
  const first = page.url();
  await expect(task(page, "דף נחיתה")).toBeVisible();
  await expect(task(page, "סיכום שבוע ההשקה")).toBeVisible();
  const landing = page.getByRole("listitem").filter({ has: task(page, "דף נחיתה") });
  await expect(landing).toContainText("דחוף");
  await expect(landing.getByText("0 מתוך 4 תת־משימות הושלמו")).toBeAttached();

  // add my own task, then save the item as a template
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה שלי");
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(task(page, "משימה שלי")).toBeVisible();
  await openTab(page, "פרטים ומטרה");
  await expect(page.getByRole("list", { name: "תגיות" }).first()).toContainText("השקה");
  await page.getByRole("button", { name: "יצירת תבנית מהפריט" }).click();
  const nameField = page.getByRole("textbox", { name: "שם התבנית" });
  await nameField.fill("");
  await page.getByRole("button", { name: "יצירת תבנית מהפריט" }).click();
  await expect(nameField).toHaveAccessibleDescription(/צריך למלא/);
  await nameField.fill(`שלי ${stamp}`);
  await page.getByRole("button", { name: "יצירת תבנית מהפריט" }).click();
  await expect(page.getByText("התבנית נשמרה")).toBeVisible();

  // a second item from my template has all seven tasks
  await createFrom(page, `מהתבנית ${stamp}`, `שלי ${stamp}`);
  await expect(task(page, "משימה שלי")).toBeVisible();
  await expect(task(page, "דף נחיתה")).toBeVisible();
  await expect(page.getByText("0 מתוך 4 תת־משימות הושלמו")).toBeAttached();
  await deleteOpenItem(page);

  // my templates in the settings, and delete it
  await page.goto("/settings?section=data");
  const remove = page.getByRole("button", { name: `מחיקה: התבנית "שלי ${stamp}"` });
  await remove.click();
  await expect(remove).toHaveCount(0);

  await page.goto(first);
  await deleteOpenItem(page);
});
