import { expect, test, type Page } from "@playwright/test";
import { createIdea, hasAccount, login } from "./helpers";

/* Stage 2 part 4: the daily summary and my own order of the today list. Needs migration 0036. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

async function addTask(page: Page, title: string) {
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` })).toBeVisible();
}

test("the summary shows, and a task can be moved up by hand", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const first = `ראשונה ${stamp}`;
  const second = `שנייה ${stamp}`;
  await login(page);
  await createIdea(page, `סדר ${stamp}`);
  await addTask(page, first);
  await addTask(page, second);

  await page.goto("/today");
  const dialog = page.getByRole("dialog", { name: "הוספת משימות להיום" });
  // the button can be clicked before the page is interactive: retry until the dialog opens
  await expect(async () => {
    await page.getByRole("button", { name: "הוסף להיום" }).first().click();
    await expect(dialog).toBeVisible({ timeout: 1500 });
  }).toPass();
  // the first task of an item can already be on the list (it became the next step): add what is not
  for (const title of [first, second]) {
    const box = dialog.getByRole("checkbox", { name: new RegExp(title) });
    if (await box.count()) await box.check();
  }
  await dialog.getByRole("button", { name: /^הוספת \d+ משימות$|^הוספת משימה אחת$/ }).click();
  await expect(dialog).toBeHidden();

  await expect(page.getByRole("region", { name: "סיכום היום" })).toBeVisible();

  const list = page.getByRole("list", { name: "לעבוד עליהן היום" });
  const titles = async () => list.innerText();
  await expect(list.getByText(second)).toBeVisible();

  await page.getByRole("link", { name: "סדר ידנית" }).click();
  await expect(page).toHaveURL(/order=manual/);
  await list.getByRole("button", { name: `למעלה: ${second}` }).click();
  await expect(async () => {
    const text = await titles();
    expect(text.indexOf(second)).toBeLessThan(text.indexOf(first));
  }).toPass();

  // it stays that way after a reload, outside the manual mode too
  await page.goto("/today");
  const text = await titles();
  expect(text.indexOf(second)).toBeLessThan(text.indexOf(first));
});
