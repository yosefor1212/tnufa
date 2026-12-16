import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 8f: notification settings (sending itself needs a real phone; see docs/acceptance.md). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("notification settings per device", async ({ page }, info) => {
  await login(page);
  await page.goto("/settings?section=notifications");
  await expect(page.getByRole("heading", { name: "התראות בטלפון" })).toBeVisible();
  if (info.project.name === "iphone") {
    // in Safari (not the installed app) iPhone can't get notifications: explain how
    await expect(page.getByText(/באייפון, התראות עובדות רק מהאפליקציה המותקנת/)).toBeVisible();
  } else {
    await expect(page.getByRole("button", { name: "הפעלת התראות במכשיר הזה" })).toBeVisible();
  }
  await expect(
    page.getByRole("checkbox", { name: "תזכורת בוקר עם המשימות של היום" }),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "התראה כשעבר תאריך היעד של משימה" }),
  ).toBeVisible();
});
