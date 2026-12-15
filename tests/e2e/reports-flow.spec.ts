import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/*
 * Reports against a real Supabase project: a completed task shows up on the
 * right day (acceptance 1), undo removes it (2), stage/type/pause changes are
 * listed (3), and archived items stay in reports (12).
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });

test("reports: completed tasks, undo, changes and archive", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `דוח ${stamp}`;
  const task = `לסגור ספק ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(task);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await page.getByRole("checkbox", { name: `סימון "${task}" כהושלמה` }).click();
  // The checkbox flips optimistically; the history line means the server saved it.
  await openSection(page);
  const history = page.getByRole("listitem");
  await expect(history.getByText(`השלמת משימה: "${task}"`)).toBeVisible();
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("combobox", { name: "שלב", exact: true }).selectOption("validating");
  await expect(page.getByText("שלב: בבדיקה").first()).toBeVisible();
  await page.getByRole("combobox", { name: "סוג", exact: true }).selectOption("business");
  await expect(page.getByText("עסק · שלב: בבדיקה").first()).toBeVisible();
  await openSection(page);
  await expect(page.getByText('שינוי שלב: מ"רעיון" ל"בבדיקה"')).toBeVisible();
  await expect(page.getByText('שינוי סוג: מ"רעיון" ל"עסק"')).toBeVisible();

  // item report for today, reached from the item page
  await page.getByRole("link", { name: "דוח הפריט" }).click();
  await page.waitForURL(/\/reports\?/);
  await page.getByRole("navigation", { name: "תקופה" }).getByRole("link", { name: "יום" }).click();
  await expect(page.getByRole("heading", { name: /^יום \d+\.\d+\.\d{4}$/ })).toBeVisible();
  await expect(page.getByTestId("report-total")).toHaveText("1");
  const list = page.getByRole("list", { name: "המשימות שהושלמו" });
  await expect(list.getByText(task)).toBeVisible();
  await openSection(page, "שינויים בתקופה");
  const changes = page.getByRole("list", { name: "שינויים בתקופה" });
  await expect(changes.getByText('שינוי שלב: מ"רעיון" ל"בבדיקה"')).toBeVisible();
  await expect(changes.getByText('שינוי סוג: מ"רעיון" ל"עסק"')).toBeVisible();
  const reportUrl = page.url();
  // 17ג: the week has a bar chart, with words and a table beside it
  await page.getByRole("navigation", { name: "תקופה" }).getByRole("link", { name: "שבוע" }).click();
  await expect(page.getByRole("heading", { name: "לפי ימים" })).toBeVisible();
  await expect(page.getByTestId("chart-summary")).toContainText('סה"כ');
  await page.getByText("הצגה כטבלה").click();
  await expect(page.getByRole("table")).toBeVisible();

  // "my report" for this week includes it too, with the per-item line
  await page
    .getByRole("navigation", { name: "סוג דוח" })
    .getByRole("link", { name: "הדוח שלי" })
    .click();
  await expect(page).not.toHaveURL(/mode=item/);
  await page.getByRole("navigation", { name: "תקופה" }).getByRole("link", { name: "שבוע" }).click();
  await expect(page.getByRole("heading", { name: /^שבוע / })).toBeVisible();
  await page.getByRole("combobox", { name: "פריט" }).selectOption({ label: "כל הפריטים" });
  await expect(page.getByRole("link", { name: `משימה אחת הושלמה השבוע ב${name}` })).toBeVisible();

  // the previous day has nothing from this item
  await page.goto(reportUrl);
  await page.getByRole("link", { name: "לתקופה הקודמת" }).click();
  await expect(page.getByText("לא הושלמו משימות בתקופה הזו")).toBeVisible();

  // archive: still in reports (marked as archived in the filter)
  await page.goto(itemUrl);
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "העברה לארכיון" }).click();
  await expect(page.getByText("הפריט בארכיון.")).toBeVisible();
  await page.goto(reportUrl);
  await expect(page.getByTestId("report-total")).toHaveText("1");
  await openSection(page, "שינויים בתקופה");
  await expect(changes.getByText("העברה לארכיון")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "פריט" })).toContainText(`${name} (בארכיון)`);

  // undo the completion: gone from the report
  await page.goto(itemUrl);
  await page.getByRole("checkbox", { name: `ביטול ההשלמה של "${task}"` }).click();
  await openSection(page);
  await expect(history.getByText(`ביטול השלמה: "${task}"`)).toBeVisible();
  await page.goto(reportUrl);
  await expect(page.getByText("לא הושלמו משימות בתקופה הזו")).toBeVisible();

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
