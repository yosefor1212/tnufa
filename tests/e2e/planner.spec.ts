import { expect, test } from "@playwright/test";
import { createIdea, hasAccount, login } from "./helpers";

/* Stage 2 part 5: the weekly and monthly planning screen. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("a task without a day gets one from the planning screen", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `לשבץ ${stamp}`;
  await login(page);
  await createIdea(page, `תכנון ${stamp}`);
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` })).toBeVisible();

  // a month far ahead: placing the task there leaves today's list (shared test account) alone
  await page.goto("/planner?period=month&date=2027-06-15");
  await expect(page.getByRole("heading", { name: "תכנון שבועי וחודשי", level: 1 })).toBeVisible();
  const place = page.getByRole("button", { name: `שבץ: ${title}` });
  await expect(place).toBeVisible();
  // the button can be pressed before the page is interactive: retry until the task leaves the list
  await expect(async () => {
    await place.click({ timeout: 1000 });
    await expect(place).toHaveCount(0, { timeout: 1500 });
  }).toPass();

  const days = page.getByRole("list", { name: "ימי התקופה" });
  await expect(days.getByText(title)).toBeVisible();

  // the week view of the same date: the task is on June 1st, so only the month shows it
  await page.getByRole("link", { name: "שבוע", exact: true }).click();
  await expect(page).toHaveURL(/period=week/);
  await expect(page.getByRole("list", { name: "ימי התקופה" }).getByText(title)).toHaveCount(0);
});
