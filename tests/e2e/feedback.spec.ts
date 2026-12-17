import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 4: feedback and bug reports from inside the app (settings, "עזרה ומידע משפטי"). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("a person sends a bug report from the settings", async ({ page }) => {
  await login(page);
  await page.goto("/settings?section=help");
  await expect(page.getByRole("heading", { name: "משוב ודיווח על תקלה" })).toBeVisible();
  const send = page.getByRole("button", { name: "שליחה", exact: true });
  await expect(send).toBeDisabled();
  await expect(async () => {
    await page.getByLabel("ההודעה", { exact: true }).fill("בדיקה אוטומטית: אפשר להתעלם");
    await expect(send).toBeEnabled({ timeout: 1500 });
  }).toPass();
  await page.getByLabel("על מה ההודעה").selectOption("idea");
  await send.click();
  await expect(page.getByText("תודה! ההודעה נשלחה.")).toBeVisible();
  await expect(page.getByLabel("ההודעה", { exact: true })).toHaveValue("");
});
