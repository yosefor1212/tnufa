import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 10d: the public pricing page and "my subscription". Paying isn't open yet. */

test("pricing: monthly / yearly prices incl. VAT, pay button says soon", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: "תוכניות ומחירים", level: 1 })).toBeVisible();
  const pro = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "פרו" }) });
  const family = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "משפחתי" }) });
  await expect(pro).toContainText("₪14.90");
  await expect(family).toContainText("₪24.90");
  await expect(page.getByText('כל המחירים בשקלים וכוללים מע"מ.')).toBeVisible();

  await page.getByRole("radio", { name: "שנתי" }).check({ force: true });
  await expect(pro).toContainText("₪119");
  await expect(pro).toContainText("חיסכון של 33%");
  await expect(family).toContainText("₪199");
  await expect(pro.getByRole("button", { name: "בקרוב" })).toBeDisabled();
  // no founder plan on the public page
  await expect(page.getByRole("heading", { name: /מייסד/ })).toHaveCount(0);
});

test("my subscription: plan, usage, cancelling explained", async ({ page }) => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD");
  await login(page);
  await page.goto("/settings?section=subscription");
  await page.getByRole("link", { name: "המנוי שלי" }).click();
  await expect(page.getByRole("heading", { name: "המנוי שלי", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "המצב שלי" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "שימוש", level: 3 })).toBeVisible();
  await expect(page.getByText(/^\d+ (מתוך \d+ )?פריטים פעילים/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "ביטול מנוי" })).toBeVisible();
  await page.getByRole("link", { name: "לתוכניות ומחירים" }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  // logged in: a way back to "my subscription" (founders have no public plan to highlight)
  await expect(page.getByRole("link", { name: "המנוי שלי" })).toBeVisible();
});

test("payment webhook is off until payments open", async ({ request }) => {
  const res = await request.post("/api/billing/webhook/payplus", {
    data: { transaction: { uid: "x" } },
  });
  expect(res.status()).toBe(503);
});
