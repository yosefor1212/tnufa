import { expect, test } from "@playwright/test";
import { deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 12א: free text in the quick add ("מחר ב־17:00 לשלוח הצעה ל־<item> דחוף") is read
 * into day, hour, urgency and item, shown before saving, and saved that way.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("quick add reads day, hour, urgency and item from free text", async ({ page }, info) => {
  const idea = `טקסט חופשי ${info.project.name.replace(/\s+/g, "")}${Date.now()}`;
  await login(page);
  await page.goto("/today");
  const openQuickAdd = page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true });
  await openQuickAdd.click();
  const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
  // 17ב: from Today it opens on the task tab, with the personal "כללי" item
  await expect(dialog.getByRole("tab", { name: "משימה", exact: true })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(dialog.getByRole("combobox", { name: "פריט" }).locator("option:checked")).toHaveText(
    "כללי",
  );
  await dialog.getByRole("tab", { name: "רעיון חדש" }).click();
  await dialog.getByRole("textbox", { name: "מה הרעיון?" }).fill(idea);
  await dialog.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByRole("status").filter({ hasText: "הרעיון נשמר" })).toBeVisible();

  await openQuickAdd.click();
  const field = dialog.getByRole("textbox", { name: "משימה" });
  await field.fill(`מחר ב-17:00 לשלוח הצעה ל-${idea} דחוף`);

  const preview = dialog.locator("#quick-title-hint");
  await expect(preview).toContainText("זיהיתי");
  await expect(preview).toContainText(`לשלוח הצעה ל-${idea}`);
  await expect(preview).toContainText("מחר");
  await expect(preview).toContainText("17:00");
  await expect(preview).toContainText("דחוף");
  // The item was picked from its name in the text.
  await expect(dialog.getByRole("combobox", { name: "פריט" })).toHaveValue(/[0-9a-f-]{36}/);
  await expect(field).toHaveAccessibleDescription(/זיהיתי/);

  await dialog.getByRole("button", { name: "שמירה" }).click();
  const toast = page.getByRole("status").filter({ hasText: "המשימה נשמרה" });
  await toast.getByRole("link", { name: "לפתיחה" }).click();
  await expect(page.getByRole("heading", { name: idea, level: 1 })).toBeVisible();
  const title = `לשלוח הצעה ל-${idea}`;
  const row = page.getByRole("listitem").filter({
    has: page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }),
  });
  await expect(row).toContainText("דחוף");
  await expect(row).toContainText("מחר");
  await expect(row).toContainText("17:00");

  await deleteOpenItem(page);
});

test("the free text reading can be turned off", async ({ page }) => {
  await login(page);
  await page.goto("/today");
  await page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true }).click();
  const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
  const smart = dialog.getByRole("checkbox", { name: /לזהות יום, שעה/ });
  const loaded = dialog
    .getByRole("combobox", { name: "פריט" })
    .or(dialog.getByText("עוד אין פריטים"));
  await expect(loaded).toBeVisible();
  // An account without items has no task tab content to test.
  if (!(await smart.isVisible())) return;
  await dialog.getByRole("textbox", { name: "משימה" }).fill("מחר לשלוח דחוף");
  await expect(dialog.locator("#quick-title-hint")).toContainText("דחוף");
  await smart.uncheck();
  await expect(dialog.locator("#quick-title-hint")).toHaveCount(0);
});
