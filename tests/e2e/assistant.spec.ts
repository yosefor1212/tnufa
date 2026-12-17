import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 3 part 6: the AI assistant screen. Without a model key (the local stack, and production
 * until the key is set) it says it is not available yet and asks nothing; with one, it only
 * proposes and creates after approval (the answer is read and validated in tests/unit/ai-proposals.test.ts).
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the assistant screen shows its quota and the approval promise", async ({ page }) => {
  await login(page);
  await page.goto("/assistant");
  await expect(page.getByRole("heading", { name: "עוזר AI", level: 1 })).toBeVisible();
  await expect(page.getByText(/שום דבר לא קורה לפני שתאשר/)).toBeVisible();
  await expect(page.getByText(/נותרו \d+ בקשות מתוך \d+ החודש/)).toBeVisible();
  const text = page.getByLabel("מה תרצה לסדר?");
  const configured = await text.isEnabled();
  if (!configured) {
    await expect(page.getByText(/העוזר עוד לא הופעל/)).toBeVisible();
    await expect(page.getByRole("button", { name: "הצע לי" })).toBeDisabled();
  } else {
    await expect(page.getByRole("button", { name: "הצע לי" })).toBeDisabled(); // no text yet
  }
});
