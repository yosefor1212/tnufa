import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 4: the public home page. Logged-out visitors see it; signed-in ones go to "היום". */

test("the home page explains the value and leads to signup", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "הרעיונות והעסקים שלך, במקום אחד", level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "מרעיון לתוכנית", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "תוכניות ומחירים" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "שאלות נפוצות" })).toBeVisible();
  // real screenshots, all loaded
  const shots = page.getByRole("img", { name: /מסך היום|דף פריט|מסך מנכ״ל|רשימת הרעיונות/ });
  await expect(shots).toHaveCount(4);
  for (const img of await shots.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect
      .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
      .toBe(true);
  }
  // the free plan limits and the trial are spelled out
  await expect(page.getByText("בתום החודש חוזרים אוטומטית לתוכנית החינמית")).toBeVisible();
  // a FAQ answer opens
  await page.getByText("מה קורה אחרי חודש הניסיון?").click();
  await expect(page.getByText(/שום דבר לא נמחק/)).toBeVisible();
  // the call to action leads to signup
  await page.getByRole("link", { name: "הרשמה חינם" }).first().click();
  await expect(page).toHaveURL(/\/signup$/);
});

test("the home page demo turns four answers into a score and a plan", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "נסה בעצמך: מרעיון לתוכנית" })).toBeVisible();
  await expect(page.getByTestId("demo-result")).toHaveCount(0);
  for (const question of [
    "כמה הבעיה הזו כואבת לאנשים?",
    "כמה ברור מי ישלם על זה?",
    "כמה יישאר בכיס אחרי ההוצאות?",
    "כמה זה שונה וטוב יותר ממה שכבר יש?",
  ]) {
    await page.getByRole("group", { name: question }).getByRole("radio").last().check();
  }
  const result = page.getByTestId("demo-result");
  await expect(result).toContainText("100 מתוך 100");
  await expect(result).toContainText("שווה להשקיע");
  await expect(result.getByRole("link", { name: /הרשמה חינם/ })).toHaveAttribute("href", "/signup");
});

test("the home page fits the screen", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a signed-in visitor goes from / to today", async ({ page }) => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD");
  await login(page);
  await page.goto("/");
  await expect(page).toHaveURL(/\/today$/);
});
