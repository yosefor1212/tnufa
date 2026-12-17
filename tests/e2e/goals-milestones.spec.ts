import { expect, test } from "@playwright/test";
import { createIdea, hasAccount, login, openTab, openFold } from "./helpers";

/* Stage 2 part 2: extra goals and milestones on the item page. Needs migration 0035. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("an item gets a second goal and its milestones are ticked off", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, `יעדים ${stamp}`);
  await openTab(page, "פרטים ומטרה");
  await openFold(page, "מטרות נוספות");
  await openFold(page, "אבני דרך");

  // A second goal with a numeric target, then progress.
  await page.getByRole("button", { name: "הוסף מטרה" }).click();
  await page.getByRole("textbox", { name: "שם המטרה" }).fill("עשרה לקוחות");
  await page.getByRole("textbox", { name: "יעד (מספר)" }).fill("10");
  await page.getByRole("textbox", { name: "יחידה (למשל לקוחות, ₪)" }).fill("לקוחות");
  await page.getByRole("button", { name: "שמור מטרה" }).click();
  const goals = page.getByRole("list", { name: "מטרות נוספות" });
  await expect(goals.getByText("0 מתוך 10 לקוחות")).toBeVisible();
  await goals.getByRole("textbox", { name: 'כמה הושג ב"עשרה לקוחות"' }).fill("4");
  await goals.getByRole("button", { name: "עדכן" }).click();
  await expect(goals.getByText("4 מתוך 10 לקוחות")).toBeVisible();

  // Milestones in their fixed order.
  const miles = page.getByRole("list", { name: "אבני דרך" });
  await expect(miles.getByRole("listitem")).toHaveCount(6);
  await miles.getByRole("checkbox", { name: "אפיון" }).check();
  await expect(miles.getByText(/הושגה ב־/)).toBeVisible();
  await page.reload();
  await openTab(page, "פרטים ומטרה");
  await openFold(page, "אבני דרך");
  await openFold(page, "מטרות נוספות");
  await expect(
    page.getByRole("list", { name: "אבני דרך" }).getByRole("checkbox", { name: "אפיון" }),
  ).toBeChecked();

  await goals.getByRole("button", { name: 'הסרה: "עשרה לקוחות"' }).click();
  await expect(goals).toHaveCount(0);
});
