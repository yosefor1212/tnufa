import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/*
 * Account-wide settings. Saving the settings form writes every field, so tests that
 * change settings would overwrite each other if they ran in parallel: they live here,
 * run one after another, on one project only.
 */
/** 17ז: the "how I work" form (the account group has two forms, each with its own save). */
const saveWork = (page: Page) =>
  page
    .locator("form", { has: page.getByRole("textbox", { name: "כמה ימים רעיון חדש מחכה" }) })
    .getByRole("button", { name: "שמירה", exact: true })
    .click();

test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "account-wide setting: one project only");
});

test("settings are saved", async ({ page }) => {
  await login(page);
  await page.goto("/settings?section=account");
  await page.getByLabel("אחרי כמה ימים בלי התקדמות להזכיר").fill("15");
  await saveWork(page);
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("אחרי כמה ימים בלי התקדמות להזכיר")).toHaveValue("15");
  await page.getByLabel("אחרי כמה ימים בלי התקדמות להזכיר").fill("14");
  await saveWork(page);
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
});

test("parking settings are saved", async ({ page }) => {
  await login(page);
  await page.goto("/settings?section=account");
  const days = page.getByRole("textbox", { name: "כמה ימים רעיון חדש מחכה" });
  const limit = page.getByRole("textbox", { name: "כמה פריטים בעבודה במקביל" });
  await expect(page.getByRole("checkbox", { name: /אם עושים לרעיון בדיקת כדאיות/ })).toBeVisible();
  await days.fill("3");
  await limit.fill("5");
  await saveWork(page);
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  await page.reload();
  await expect(days).toHaveValue("3");
  await expect(limit).toHaveValue("5");
  await days.fill("7");
  await limit.fill("3");
  await saveWork(page);
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
});

test("focus alert above the focus limit", async ({ page }) => {
  const stamp = Date.now();
  await login(page);
  // new items start parked; with 0 parking days they can be activated right away
  const setFocusLimit = async (n: string, parkingDays: string) => {
    await page.goto("/settings?section=account");
    await page.getByRole("textbox", { name: "כמה פריטים בעבודה במקביל" }).fill(n);
    await page.getByRole("textbox", { name: "כמה ימים רעיון חדש מחכה" }).fill(parkingDays);
    await saveWork(page);
    await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();
  };
  const urls: string[] = [];
  try {
    await setFocusLimit("1", "0");
    for (const n of [1, 2]) {
      await createIdea(page, `פוקוס ${n} ${stamp}`);
      await page.getByRole("button", { name: /^(להתחיל לעבוד עליו|להתחיל בכל זאת)$/ }).click();
      await openSection(page);
      await expect(page.getByText("יצא מההמתנה")).toBeVisible();
      await openTab(page, "פרטים ומטרה");
      await page.getByRole("combobox", { name: "שלב", exact: true }).selectOption("validating");
      await openSection(page);
      await expect(page.getByText("עבר מרעיון לבדיקה")).toBeVisible();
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

test("weekly review: sections, focus for next week, weekly email", async ({ page }) => {
  const name = `פוקוס שבועי ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.goto("/review");
    await expect(page.getByRole("heading", { name: "סיכום שבועי", level: 1 })).toBeVisible();
    for (const title of [
      "מה התקדם",
      "מה תקוע",
      "מה הוזנח",
      "מטרות בסיכון",
      "3 החשובים של השבוע הבא",
    ]) {
      await expect(page.getByRole("heading", { name: title, level: 2 })).toBeVisible();
    }
    const focus = page.getByRole("region", { name: "3 החשובים של השבוע הבא" });
    // clear earlier picks, then choose the new item
    for (const box of await focus.getByRole("checkbox", { checked: true }).all()) {
      await box.uncheck();
    }
    await focus.getByRole("checkbox", { name: new RegExp(name) }).check();
    await expect(focus.getByText("נבחר אחד מתוך 3")).toBeVisible();
    await focus.getByRole("button", { name: "שמירת 3 החשובים" }).click();
    await expect(focus.getByText("נשמר", { exact: true })).toBeVisible();
    await page.reload();
    await expect(focus.getByRole("checkbox", { name: new RegExp(name) })).toBeChecked();

    const email = page.getByRole("region", { name: "מייל סיכום שבועי" });
    await email.getByRole("button", { name: "הפעלת המייל השבועי" }).click();
    await expect(email.getByText("המייל השבועי הופעל")).toBeVisible();
    await page.goto("/settings?section=notifications");
    await expect(
      page.getByRole("checkbox", { name: "מייל סיכום שבועי בכל יום שישי בבוקר" }),
    ).toBeChecked();
    await page.goto("/review");
    await email.getByRole("button", { name: "הפסקת המייל השבועי" }).click();
    await expect(email.getByText("המייל השבועי הופסק")).toBeVisible();
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});
