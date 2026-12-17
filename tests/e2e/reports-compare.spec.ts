import { expect, test } from "@playwright/test";
import { createIdea, hasAccount, login } from "./helpers";

/* Stage 2 part 5: every report compares the period with the one before it. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the report compares with the previous period", async ({ page }, info) => {
  await login(page);
  await createIdea(page, `השוואה ${info.project.name} ${Date.now()}`);
  for (const period of ["week", "month"] as const) {
    await page.goto(`/reports?period=${period}`);
    const card = page.getByRole("list", { name: "לעומת התקופה הקודמת" });
    await expect(card).toBeVisible();
    await expect(card.getByText("משימות שהושלמו")).toBeVisible();
    await expect(card.getByText("הושלמו באיחור")).toBeVisible();
    await expect(card).toContainText(period === "week" ? "השבוע הקודם" : "החודש הקודם");
  }
});
