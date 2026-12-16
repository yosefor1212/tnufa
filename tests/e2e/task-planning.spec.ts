import { expect, test, type Locator } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 9a: optional task fields (urgency with a word and a symbol, day and hour,
 * duration), urgency-first order, and planned-for-today tasks showing on Today.
 */
/** The visible chip of a radio (the radio itself is visually hidden). */
const chip = (group: Locator, name: string) =>
  group.locator("label").filter({ has: group.page().getByRole("radio", { name, exact: true }) });

test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("urgency, day, hour and duration", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `תכנון ${stamp}`;
  const plain = `רגילה ${stamp}`;
  const urgent = `דחופה ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  // a plain task first
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(plain);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  const list = page.getByRole("list", { name: "משימות" });
  await expect(list.getByText(plain)).toBeVisible();

  // then an urgent one for today at 09:30, 30 minutes
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(urgent);
  await page.getByText("עוד אפשרויות").click();
  const urgency = page.getByRole("group", { name: "דחיפות" });
  await chip(urgency, "דחוף").click();
  await expect(urgency.getByRole("radio", { name: "דחוף" })).toBeChecked();
  await page.getByRole("group", { name: "מתי לבצע" }).getByText("היום", { exact: true }).click();
  await page.getByLabel("שעה (לא חובה)").fill("09:30");
  await page.getByRole("group", { name: "כמה זמן זה ייקח" }).getByText("30 דק'").click();
  await page.getByRole("button", { name: "הוספה", exact: true }).click();

  // urgent comes first, with the word, the hour and the duration
  const rows = list.getByRole("listitem");
  await expect(rows.first()).toContainText(urgent);
  await expect(rows.first()).toContainText("● דחוף");
  await expect(rows.first()).toContainText("לביצוע היום · בשעה 09:30");
  await expect(rows.first()).toContainText("30 דק'");

  // Today shows it without picking it
  await page.goto("/today");
  const today = page.getByRole("list", { name: "לעבוד עליהן היום" });
  await expect(today.getByText(urgent)).toBeVisible();
  await expect(today.getByText(plain)).toHaveCount(0);

  // edit: change to "general", no day
  await page.goto(itemUrl);
  await page.getByRole("button", { name: `עריכה: "${urgent}"` }).click();
  await chip(page.getByRole("group", { name: "דחיפות" }), "כללי").click();
  await page.getByRole("group", { name: "מתי לבצע" }).getByText("לא נקבע").click();
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(rows.last()).toContainText(urgent);
  await expect(rows.last()).toContainText("■ כללי");
  await expect(rows.last()).not.toContainText("לביצוע");

  // one tap on the circle completes it
  await page.getByRole("checkbox", { name: `סימון "${urgent}" כהושלמה` }).click();
  await expect(page.getByRole("list", { name: "הושלמו" }).getByText(urgent)).toBeVisible();

  await deleteOpenItem(page);
});

test("17ט: a task whose hour has passed says how late it is, and gets a new hour", async ({
  page,
}, info) => {
  const name = `איחור ${info.project.name} ${Date.now()}`;
  const late = `לבנות אתר ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill(late);
    await page.getByText("עוד אפשרויות").click();
    await page.getByRole("group", { name: "מתי לבצע" }).getByText("היום", { exact: true }).click();
    await page.getByLabel("שעה (לא חובה)").fill("00:00");
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("list", { name: "משימות" }).getByText(late)).toBeVisible();

    await page.goto("/today");
    const row = page
      .getByRole("list", { name: "לעבוד עליהן היום" })
      .getByRole("listitem")
      .filter({ hasText: late })
      .last();
    await expect(row.getByTestId("late-badge")).toHaveText(/^באיחור של /);

    // "הבא בתור" (when it shows this task: other tests share the account)
    const next = page.getByRole("region", { name: "הבא בתור" });
    if (await next.getByText(late).isVisible()) {
      await expect(next.getByTestId("late-badge")).toBeVisible();
      await next.getByRole("button", { name: `לקבוע שעה חדשה: "${late}"` }).click();
      const dialog = page.getByRole("dialog", { name: "עריכת משימה" });
      await expect(dialog.locator('input[name="scheduled_at"]')).toBeFocused();
      await dialog.locator('input[name="scheduled_at"]').fill("23:55");
      await dialog.getByRole("button", { name: "שמירה", exact: true }).click();
      await expect(row.getByTestId("late-badge")).toHaveCount(0);
    }
  } finally {
    await page.goto("/items");
    await page.getByRole("link", { name }).first().click();
    await deleteOpenItem(page);
  }
});

test("a task can be a meeting or a reminder (11b)", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `מפגש ${stamp}`;
  await login(page);
  await createIdea(page, `סוגים ${stamp}`);
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByText("עוד אפשרויות").click();
  const kind = page.getByRole("group", { name: "סוג" });
  await expect(kind.getByRole("radio", { name: "משימה" })).toBeChecked();
  await chip(kind, "פגישה").click();
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  const list = page.getByRole("list", { name: "משימות" });
  const row = list.getByRole("listitem").filter({ hasText: title });
  await expect(row).toContainText("פגישה");

  await page.getByRole("button", { name: `עריכה: "${title}"` }).click();
  await chip(row.getByRole("group", { name: "סוג" }), "תזכורת").click();
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(row).toContainText("תזכורת");
  await deleteOpenItem(page);
});
