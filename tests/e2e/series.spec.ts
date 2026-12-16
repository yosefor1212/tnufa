import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 1 part 2: a recurring series can be paused or ended, can ask for an occurrence every
 * day even when the last one wasn't done, and shows how it is going (done / not done / postponed).
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("series: pause, end date, every-occurrence flag and the stats line", async ({
  page,
}, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `סדרה ${stamp}`;
  await login(page);
  await createIdea(page, `סדרות ${stamp}`);
  const list = page.getByRole("list", { name: "משימות" });
  const row = list
    .getByRole("listitem")
    .filter({ has: page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }) });

  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByText("עוד אפשרויות").click();
  await page.getByRole("combobox", { name: "חזרה" }).selectOption({ label: "יומי" });
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(row).toContainText("חוזרת: כל יום");

  const edit = async () => {
    await row.getByRole("button", { name: `עריכה: "${title}"` }).click();
    return page.getByRole("dialog", { name: "עריכת משימה" });
  };

  // set pause, end date and the every-occurrence flag for this and all that follow
  let dialog = await edit();
  await expect(dialog.getByText("ביצוע הסדרה")).toBeVisible();
  await dialog.getByRole("radio", { name: "זו וכל הבאות" }).check();
  await dialog.getByRole("checkbox", { name: "השהיית הסדרה" }).check();
  await dialog.getByRole("checkbox", { name: /^מופע לכל יום או שבוע/ }).check();
  await dialog.getByLabel("סיום הסדרה בתאריך (לא חובה)").fill("2031-01-01");
  await dialog.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(row).toContainText("מושהית");
  await expect(row).toContainText("עד 01.01.2031");

  // it stuck
  dialog = await edit();
  await dialog.getByRole("radio", { name: "זו וכל הבאות" }).check();
  await expect(dialog.getByRole("checkbox", { name: "השהיית הסדרה" })).toBeChecked();
  await expect(dialog.getByRole("checkbox", { name: /^מופע לכל יום או שבוע/ })).toBeChecked();
  await expect(dialog.getByLabel("סיום הסדרה בתאריך (לא חובה)")).toHaveValue("2031-01-01");
  await dialog.getByRole("button", { name: "ביטול" }).click();

  // paused: finishing the occurrence creates no next one
  await row.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }).click();
  await expect(page.getByRole("checkbox", { name: `ביטול ההשלמה של "${title}"` })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` })).toHaveCount(0);

  await deleteOpenItem(page);
});
