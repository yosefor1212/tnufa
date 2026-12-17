import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/* Stage 8c, 17ז: a new item waits ("בהמתנה") unless asked to start now; a complete scorecard (or
 * time) lets it start. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("new item is parked, then activated after the scorecard", async ({ page }, info) => {
  const name = `חניה ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);

  const notice = page.getByRole("region", { name: "הפריט בהמתנה (לא עכשיו)" });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("אפשר יהיה להפעיל ב־");
  await expect(notice).toContainText('אחרי "בדיקת כדאיות"');
  await expect(
    page.getByRole("button", { name: /^(להתחיל לעבוד עליו|להתחיל בכל זאת)$/ }),
  ).toHaveCount(0);

  // in the list it sits in the "parking" section, not with the active items
  await page.goto("/items");
  const parking = page.getByRole("list", { name: "בהמתנה (לא עכשיו)" });
  await expect(parking.getByRole("heading", { name, level: 2 })).toBeVisible();
  await parking.getByRole("heading", { name, level: 2 }).click();

  // 17ז: all 7 questions of "בדיקת כדאיות" answered (the third answer each time = 4)
  await page.getByRole("button", { name: "בדיקת כדאיות" }).first().click();
  const wizard = page.getByRole("dialog", { name: /^בדיקת כדאיות: / });
  for (let i = 0; i < 7; i++) {
    await expect(wizard.getByText(`${i + 1} מתוך 7`, { exact: true })).toBeVisible();
    await wizard.getByRole("group", { name: "התשובות" }).getByRole("button").nth(2).click();
  }
  await expect(wizard).toBeHidden();
  await openSection(page, "בדיקת כדאיות");
  await expect(page.getByTestId("score-total").filter({ visible: true })).toHaveText("75 מתוך 100");
  await expect(notice).toContainText("אפשר להפעיל עכשיו.");
  await page.getByRole("button", { name: /^(להתחיל לעבוד עליו|להתחיל בכל זאת)$/ }).click();
  await expect(notice).toHaveCount(0);
  await openSection(page);
  await expect(page.getByText("יצא מההמתנה")).toBeVisible();

  // 17ז: one "not now" button (pause and park were two)
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "לא עכשיו (העברה להמתנה)" }).click();
  await expect(page.getByText(/^הפריט בהמתנה \(לא עכשיו\)\. בחזרה לעבודה/)).toBeVisible();
  await openSection(page);
  await expect(
    page
      .getByRole("tabpanel")
      .getByText(/^העברה להמתנה \(בשלב/)
      .first(),
  ).toBeVisible();

  await deleteOpenItem(page);
});

test('17ז: "start now" in the new-item form skips the waiting', async ({ page }, info) => {
  const name = `עכשיו ${info.project.name} ${Date.now()}`;
  await login(page);
  await page.goto("/items");
  await page
    .getByRole("button", { name: /פריט חדש|הוספת הרעיון הראשון/ })
    .first()
    .click();
  await page.getByRole("textbox", { name: "שם", exact: true }).fill(name);
  const question = page.getByRole("group", { name: "להתחיל לעבוד עליו עכשיו?" });
  await expect(question.getByRole("radio", { name: "לחכות קצת (בהמתנה)" })).toBeChecked();
  await question.getByRole("radio", { name: "כן, מתחילים עכשיו" }).check();
  await page.getByRole("button", { name: "יצירה" }).click();
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await expect(page.getByRole("region", { name: "הפריט בהמתנה (לא עכשיו)" })).toHaveCount(0);
  await deleteOpenItem(page);
});
