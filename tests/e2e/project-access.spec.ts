import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* Stage 3: permissions per project. The owner restricts a project; it is marked and still works for them. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the owner restricts a project to chosen participants", async ({ page }, info) => {
  const name = `הרשאות ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("button", { name: /^פרויקטים · / }).click();
    await page.getByRole("textbox", { name: "פרויקט חדש" }).fill("כספים");
    await page.getByRole("button", { name: "הוספת פרויקט" }).click();
    await expect(page.getByRole("heading", { name: /^כספים/, level: 3 })).toBeVisible();

    await page.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" }).check();
    // Alone in the item: nobody else to choose from, and a clear sentence says so.
    await expect(page.getByText("אין עוד משתתפים בפריט")).toBeVisible();
    await page.getByRole("button", { name: "שמירת ההרשאות" }).click();

    await page.reload();
    await page.getByRole("button", { name: /^פרויקטים · / }).click();
    await expect(page.getByText("מוגבל", { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" })).toBeChecked();
  } finally {
    await deleteOpenItem(page);
  }
});
