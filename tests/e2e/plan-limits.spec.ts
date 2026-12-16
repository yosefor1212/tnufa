import { expect, test } from "@playwright/test";
import { createIdea, dismissWelcome } from "./helpers";

/*
 * Stage 10c: the Free plan's active-items limit, on the server, with a gentle message.
 * Runs only against the local stack with BILLING_ENABLED=true (a new Free account):
 *   BILLING_ENABLED=true SKIP_BUILD=1 bash scripts/local-stack/e2e.sh plan-limits
 */
const on =
  process.env.BILLING_ENABLED === "true" && (process.env.E2E_EMAIL ?? "").endsWith("@local.test");

test("Free: a third item can't be activated, nothing else is locked", async ({ page }, info) => {
  test.skip(!on, "local stack with BILLING_ENABLED=true only");
  test.skip(info.project.name !== "desktop", "one new account is enough");
  test.setTimeout(60_000);
  await page.goto("/signup");
  await page.getByRole("textbox", { name: "שם תצוגה" }).fill("חינמית");
  await page.getByRole("textbox", { name: "אימייל" }).fill(`free-${Date.now()}@local.test`);
  await page.getByLabel("סיסמה").fill("local-pass-123");
  await page.getByRole("button", { name: "יצירת חשבון" }).click();
  await expect(page).toHaveURL(/\/today/);
  await dismissWelcome(page);

  // no waiting in the parking lot, so activation is the plan's call only
  await page.goto("/settings");
  await page.getByRole("textbox", { name: "כמה ימים רעיון חדש מחכה" }).fill("0");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("ההגדרות נשמרו")).toBeVisible();

  for (const n of [1, 2, 3]) {
    await createIdea(page, `מגבלה ${n}`);
    await page.getByRole("button", { name: /^(להתחיל לעבוד עליו|להתחיל בכל זאת)$/ }).click();
    if (n < 3) {
      await expect(page.getByRole("button", { name: "לא עכשיו (העברה להמתנה)" })).toBeVisible();
    } else {
      await expect(page.getByText(/אפשר עד 2 פריטים פעילים/)).toBeVisible();
      await expect(page.getByRole("link", { name: "לתוכניות ומחירים" })).toBeVisible();
      // the item stays as it was: parked, still editable
      await page.reload();
      await expect(
        page.getByRole("button", { name: /^(להתחיל לעבוד עליו|להתחיל בכל זאת)$/ }),
      ).toBeVisible();
    }
  }
});
