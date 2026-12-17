import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 2 part 3: the CEO screen. Every number is a link. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the CEO screen: numbers open their details", async ({ page }) => {
  await login(page);
  await page.goto("/ceo");
  await expect(page.getByRole("heading", { name: "מסך מנכ״ל", level: 1 })).toBeVisible();

  const numbers = page.getByRole("list", { name: "המספרים החשובים" });
  // With no active items the screen explains and offers the way forward; otherwise all numbers are links.
  if (await numbers.count()) {
    await expect(numbers.getByRole("link")).toHaveCount(9);
    await numbers.getByRole("link", { name: /^באיחור: \d+$/ }).click();
    await expect(page).toHaveURL(/\/ceo\?show=overdue/);
    await expect(page.getByRole("region", { name: "באיחור" })).toBeVisible();
    await page.getByRole("link", { name: "סגירת הפירוט" }).click();
    await expect(page.getByRole("region", { name: "באיחור" })).toHaveCount(0);
    await numbers.getByRole("link", { name: /^משימות פתוחות: \d+$/ }).click();
    await expect(page.getByRole("region", { name: "משימות פתוחות" })).toBeVisible();
  } else {
    await expect(page.getByRole("link", { name: "לפריטים" })).toBeVisible();
  }
});
