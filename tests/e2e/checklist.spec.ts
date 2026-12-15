import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 12ב: subtasks inside a task, with a "done of total" counter. Needs migration 0026. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("a task's checklist: add, tick, count, remove", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `השקה ${stamp}`;
  await login(page);
  await createIdea(page, `תת ${stamp}`);
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  const row = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }) });
  await expect(row).toBeVisible();

  // The edit panel opens the (empty) checklist.
  await row.getByRole("button", { name: `עריכה: "${title}"` }).click();
  const field = row.getByRole("textbox", { name: `תת־משימה חדשה ב"${title}"` });
  const add = row.getByRole("button", { name: `הוספה: תת־משימה ב"${title}"` });
  // Empty: explained, nothing saved.
  await add.click();
  await expect(row.getByRole("alert")).toContainText("כתבו את התת־משימה");
  await field.fill("לכתוב טקסט");
  await add.click();
  await expect(row.getByRole("checkbox", { name: "לכתוב טקסט" })).toBeVisible();
  await expect(field).toHaveValue("");
  await field.fill("לצלם");
  await add.click();
  await expect(row.getByRole("checkbox", { name: "לצלם" })).toBeEnabled();

  await row.getByRole("checkbox", { name: "לכתוב טקסט" }).check();
  await expect(row.getByText("1 מתוך 2 תת־משימות הושלמו")).toBeAttached();

  // After closing the edit panel the counter stays on the row, and survives a reload.
  await row.getByRole("button", { name: "ביטול" }).click();
  await page.reload();
  await expect(row.getByText("1 מתוך 2 תת־משימות הושלמו")).toBeAttached();
  await row.getByText("תת־משימות").first().click();
  await expect(row.getByRole("checkbox", { name: "לכתוב טקסט" })).toBeChecked();
  await row.getByRole("button", { name: 'הסרה: "לצלם"' }).click();
  await expect(row.getByRole("checkbox", { name: "לצלם" })).toHaveCount(0);
  await expect(row.getByText("1 מתוך 1 תת־משימות הושלמו")).toBeAttached();

  await deleteOpenItem(page);
});
