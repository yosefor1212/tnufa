import { expect, test, type Locator } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 9c: "plan my day". Urgent first, move and remove (with buttons, works with a
 * keyboard), a reminder 10 minutes before, and "that's my day" puts the tasks on Today.
 * Other tests run on the same account at the same time: their tasks are taken off the plan.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

const chip = (group: Locator, name: string) =>
  group.locator("label").filter({ has: group.page().getByRole("radio", { name, exact: true }) });

test("plan my day", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const short = `קצרה ${stamp}`;
  const urgent = `דחופה ${stamp}`;
  await login(page);

  await createIdea(page, `סדר יום ${stamp}`);
  const itemUrl = page.url();
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(short);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("list", { name: "משימות" }).getByText(short)).toBeVisible();
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(urgent);
  await page.getByText("עוד אפשרויות").click();
  await chip(page.getByRole("group", { name: "דחיפות" }), "דחוף").click();
  await page
    .getByRole("group", { name: "כמה זמן זה ייקח" })
    .getByText("שעה+", { exact: true })
    .click();
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("list", { name: "משימות" }).getByText(urgent)).toBeVisible();

  // Working hours wide enough for the test to run at any hour. The settings test saves the whole
  // form at the same time on the same account, so check on the planner and save again if needed.
  for (let attempt = 0; ; attempt++) {
    await page.goto("/settings?section=calendar");
    await page.getByLabel("שעת התחלה").fill("00:00");
    await page.getByLabel("שעת סיום").fill("23:45");
    await page.getByRole("button", { name: "שמירה", exact: true }).first().click();
    await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
    await page.goto("/today");
    await page.getByRole("link", { name: "סדר לי את היום" }).click();
    await expect(page.getByRole("heading", { name: "סדר לי את היום", level: 1 })).toBeVisible();
    if ((await page.getByText("בין 00:00 ל־23:45").count()) || attempt >= 3) break;
  }

  // add both tasks to the plan
  const select = page.getByLabel("משימה להוספה");
  for (const title of [short, urgent]) {
    const label = await select.locator("option", { hasText: title }).textContent();
    await select.selectOption({ label: label ?? title });
    await page.getByRole("button", { name: "הוספה לתכנון" }).click();
  }

  // only this test's tasks stay in the plan
  const timeline = page.getByRole("list", { name: "התכנון של היום" });
  const others = timeline.getByRole("listitem").filter({ hasNotText: stamp });
  while ((await others.count()) > 0) {
    await others
      .first()
      .getByRole("button", { name: /^הורדה מהתכנון:/ })
      .click();
  }
  const rows = timeline.getByRole("listitem");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText(urgent); // urgent first
  await expect(rows.first()).toContainText("שעה");
  await expect(rows.first()).toContainText(/\d\d:\d\d–\d\d:\d\d/);

  // move with the buttons
  // the button can be pressed before the page is interactive: press again until the order changes
  await expect(async () => {
    if (!(await rows.first().textContent())?.includes(short)) {
      await page.getByRole("button", { name: `למטה: ${urgent}` }).click({ timeout: 1000 });
    }
    await expect(rows.first()).toContainText(short, { timeout: 1500 });
  }).toPass();
  await expect(page.getByRole("button", { name: `למעלה: ${short}` })).toBeDisabled();

  // take one off and bring it back
  await page.getByRole("button", { name: `הורדה מהתכנון: ${short}` }).click();
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: `החזרה לתכנון: ${short}` }).click();
  await expect(rows).toHaveCount(2);

  await page.getByRole("checkbox", { name: "תזכורת 10 דק' לפני כל משימה" }).check();
  await page.getByRole("button", { name: "יאללה, זה היום שלי" }).click();
  await expect(page).toHaveURL(/\/today\?planned=2/);
  await expect(page.getByRole("status").filter({ hasText: "2 משימות שובצו להיום" })).toBeVisible();
  const today = page.getByRole("list", { name: "לעבוד עליהן היום" });
  await expect(today.getByText(short)).toBeVisible();
  await expect(today.getByText(urgent)).toBeVisible();

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
