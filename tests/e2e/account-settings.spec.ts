import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Account-wide settings. Saving the settings form writes every field, so tests that
 * change settings would overwrite each other if they ran in parallel: they live here,
 * run one after another, on one project only.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "account-wide setting: one project only");
});

test("settings are saved", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  await page.getByLabel('סף "תקוע" (ימים)').fill("15");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('סף "תקוע" (ימים)')).toHaveValue("15");
  await page.getByLabel('סף "תקוע" (ימים)').fill("14");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
});

test("parking settings are saved", async ({ page }) => {
  await login(page);
  await page.goto("/settings");
  const days = page.getByRole("spinbutton", { name: "ימי חניה לפני שאפשר להפעיל" });
  const limit = page.getByRole("spinbutton", { name: "מגבלת פריטים פעילים" });
  await expect(page.getByRole("checkbox", { name: /אחרי מילוי כרטיס הציון/ })).toBeVisible();
  await days.fill("3");
  await limit.fill("5");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  await page.reload();
  await expect(days).toHaveValue("3");
  await expect(limit).toHaveValue("5");
  await days.fill("7");
  await limit.fill("3");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
});

test("focus alert above the focus limit", async ({ page }) => {
  const stamp = Date.now();
  await login(page);
  // new items start parked; with 0 parking days they can be activated right away
  const setFocusLimit = async (n: string, parkingDays: string) => {
    await page.goto("/settings");
    await page.getByRole("spinbutton", { name: "סף פוקוס" }).fill(n);
    await page.getByRole("spinbutton", { name: "ימי חניה לפני שאפשר להפעיל" }).fill(parkingDays);
    await page.getByRole("button", { name: "שמירה", exact: true }).click();
    await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  };
  const urls: string[] = [];
  try {
    await setFocusLimit("1", "0");
    for (const n of [1, 2]) {
      await createIdea(page, `פוקוס ${n} ${stamp}`);
      await page.getByRole("button", { name: /^(הפעלה|להפעיל בכל זאת)$/ }).click();
      await expect(page.getByText("הפעלה מהחניה")).toBeVisible();
      await page.getByRole("combobox", { name: "שלב", exact: true }).selectOption("validating");
      await expect(page.getByText('שינוי שלב: מ"רעיון" ל"בבדיקה"')).toBeVisible();
      urls.push(page.url());
    }
    await page.goto("/today");
    await expect(page.getByText(/יש לך \d+ מיזמים בעבודה במקביל/)).toBeVisible();
  } finally {
    await setFocusLimit("3", "7");
    for (const url of urls) {
      await page.goto(url);
      await deleteOpenItem(page);
    }
  }
});
