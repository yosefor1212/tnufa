import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 11a: recurring tasks. Finishing one creates the next; un-finishing takes it back;
 * "only this" changes one occurrence, the next ones keep the rule's title.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("a daily task repeats; only-this edits stay with one occurrence", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `יומית ${stamp}`;
  await login(page);
  await createIdea(page, `חזרה ${stamp}`);
  const list = page.getByRole("list", { name: "משימות" });
  const open = (t: string) => list.getByRole("checkbox", { name: `סימון "${t}" כהושלמה` });
  const row = (t: string) =>
    list
      .getByRole("listitem")
      .filter({ has: page.getByRole("checkbox", { name: `סימון "${t}" כהושלמה` }) });
  // finished ones move to the "הושלמו" list
  const done = (t: string) => page.getByRole("checkbox", { name: `ביטול ההשלמה של "${t}"` });

  // weekly with no day is explained under the field, and the input stays
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByText("עוד אפשרויות").click();
  await page.getByRole("combobox", { name: "חזרה" }).selectOption({ label: "שבועי" });
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("group", { name: "באילו ימים" })).toHaveAccessibleDescription(
    "בחרו לפחות יום אחד בשבוע.",
  );
  await expect(page.getByRole("textbox", { name: "הוספת משימה" })).toHaveValue(title);

  // daily
  await page.getByRole("combobox", { name: "חזרה" }).selectOption({ label: "יומי" });
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(open(title)).toBeVisible();
  await expect(row(title)).toContainText("חוזרת: כל יום");

  // finishing creates the next one (tomorrow)
  await open(title).click();
  await expect(done(title)).toBeVisible();
  await expect(open(title)).toBeVisible();
  await expect(row(title)).toContainText("מחר");

  // un-finishing takes it back
  await done(title).click();
  await expect(open(title)).toHaveCount(1);
  await expect(done(title)).toHaveCount(0);

  // finish again; rename only the next occurrence
  await open(title).click();
  await expect(done(title)).toBeVisible();
  await expect(open(title)).toBeVisible();
  await row(title)
    .getByRole("button", { name: `עריכה: "${title}"` })
    .click();
  const dialog = page.getByRole("dialog", { name: "עריכת משימה" });
  await dialog.getByRole("radio", { name: "רק הפעם" }).check();
  await dialog.getByRole("textbox", { name: "שם המשימה" }).fill(`${title} שונה`);
  await dialog.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(open(`${title} שונה`)).toBeVisible();
  // the one after it is back to the rule's title
  await open(`${title} שונה`).click();
  await expect(open(title)).toBeVisible();

  await deleteOpenItem(page);
});
