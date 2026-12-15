import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/* Stage 8c: a new item is parked; a complete scorecard (or time) lets it be activated. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("new item is parked, then activated after the scorecard", async ({ page }, info) => {
  const name = `חניה ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);

  const notice = page.getByRole("region", { name: "הפריט בחניה" });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("אפשר יהיה להפעיל ב־");
  await expect(notice).toContainText('אחרי מילוי "כרטיס הציון"');
  await expect(page.getByRole("button", { name: /^(הפעלה|להפעיל בכל זאת)$/ })).toHaveCount(0);

  // in the list it sits in the "parking" section, not with the active items
  await page.goto("/items");
  const parking = page.getByRole("list", { name: "חניה" });
  await expect(parking.getByRole("heading", { name, level: 2 })).toBeVisible();
  await parking.getByRole("heading", { name, level: 2 }).click();

  await openSection(page, "כרטיס ציון");
  await page.getByRole("button", { name: "מילוי כרטיס הציון" }).click();
  for (const question of [
    "צורך אמיתי",
    "מי משלם",
    "עלות להגיע לשוק",
    "רווחיות",
    "בידול",
    "סקיילביליות",
    "עצמאות מהזמן שלך",
  ]) {
    const radio = page.getByRole("radio", { name: `${question}: 3 מתוך 5` });
    await page.locator("label").filter({ has: radio }).click();
  }
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByTestId("score-total")).toHaveText("21 מתוך 35");
  await expect(notice).toContainText("אפשר להפעיל עכשיו.");
  await page.getByRole("button", { name: /^(הפעלה|להפעיל בכל זאת)$/ }).click();
  await expect(notice).toHaveCount(0);
  await openSection(page);
  await expect(page.getByText("הפעלה מהחניה")).toBeVisible();

  // and back to parking
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "העברה לחניה" }).click();
  await expect(notice).toBeVisible();
  await openSection(page);
  await expect(
    page.getByRole("tabpanel").getByText("העברה לחניה", { exact: true }).first(),
  ).toBeVisible();

  await deleteOpenItem(page);
});
