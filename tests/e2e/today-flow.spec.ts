import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/*
 * Stage 3 against a real Supabase project (acceptance tests 1 and 2, the parts
 * before reports): tasks on the item page, next step, picking for today,
 * completing, undoing and removing. Runs only with E2E_EMAIL / E2E_PASSWORD.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");
test.describe.configure({ mode: "serial" });

test("tasks and the today list", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `היום ${stamp}`;
  const first = `לבדוק מחירים ${stamp}`;
  const second = `להתקשר לספק ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  // add two tasks
  const newTask = page.getByRole("textbox", { name: "הוספת משימה" });
  await newTask.fill(first);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: `סימון "${first}" כהושלמה` })).toBeVisible();
  await newTask.fill(second);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: `סימון "${second}" כהושלמה` })).toBeVisible();
  await expect(page.getByText("0 מתוך 2 הושלמו").filter({ visible: true })).toBeVisible();

  // choose the next step and add it to today from the item page
  await page.getByRole("button", { name: `הצעד הבא: לקבוע את "${first}"` }).click();
  await expect(
    page.getByRole("button", { name: new RegExp(`^הצעד הבא: "${first}"`) }),
  ).toHaveAttribute("aria-pressed", "true");
  await openSection(page);
  await expect(page.getByText(`בחירת הצעד הבא: "${first}"`)).toBeVisible();
  await openTab(page, "משימות");
  await page.getByRole("button", { name: "הוסף להיום" }).click();
  await expect(page.getByText("נמצאת ברשימת היום")).toBeVisible();

  // 17א: the calendar's "no time" row shows the same task
  await page.goto("/calendar");
  await expect(
    page.locator('[data-drop-zone="day"] [data-task-id]').filter({ hasText: first }).first(),
  ).toBeVisible();

  // today: the task is there with its item; add the second one via the picker
  await page.goto("/today");
  const openList = page.getByRole("list", { name: "לעבוד עליהן היום" });
  await expect(openList.getByText(first)).toBeVisible();
  await expect(openList.getByRole("link", { name })).toBeVisible();
  // 17ג: "next up" at the top
  await expect(page.getByRole("region", { name: "הבא בתור" })).toBeVisible();
  await page.getByRole("button", { name: "הוסף להיום" }).click();
  const dialog = page.getByRole("dialog", { name: "הוספת משימות להיום" });
  await dialog.getByRole("checkbox", { name: new RegExp(second) }).check();
  await dialog.getByRole("button", { name: "הוספת משימה אחת" }).click();
  await expect(dialog).toBeHidden();
  await expect(openList.getByText(second)).toBeVisible();

  // complete: moves to "completed today"; undo moves it back
  await page.getByRole("checkbox", { name: `סימון "${first}" כהושלמה` }).click();
  const doneList = page.getByRole("list", { name: "הושלמו היום" });
  await expect(doneList.getByText(first)).toBeVisible();
  await page.reload();
  await expect(doneList.getByText(first)).toBeVisible();
  await page.getByRole("checkbox", { name: `ביטול ההשלמה של "${first}"` }).click();
  await expect(openList.getByText(first)).toBeVisible();
  await expect(doneList.getByText(first)).toHaveCount(0);

  // 17ב: a click on the row opens the task for editing
  await openList.getByRole("button", { name: `עריכה: "${second}"` }).click();
  const edit = page.getByRole("dialog", { name: "עריכת משימה" });
  await expect(edit.getByRole("textbox", { name: "שם המשימה" })).toHaveValue(second);
  await edit.getByRole("button", { name: "ביטול" }).click();
  await expect(edit).toBeHidden();
  await expect(openList.getByRole("link", { name: /^פוקוס: / }).first()).toBeVisible();

  // postpone to tomorrow: gone from the list, planned for tomorrow on the item
  await page.getByRole("button", { name: `מחר: לדחות את "${second}" למחר` }).click();
  await expect(openList.getByText(second)).toHaveCount(0);

  // complete again, then check the item page and its history
  await page.getByRole("checkbox", { name: `סימון "${first}" כהושלמה` }).click();
  await expect(doneList.getByText(first)).toBeVisible();
  await page.goto(itemUrl);
  await expect(page.getByText("הצעד הבא הושלם!")).toBeVisible();
  await expect(page.getByText("1 מתוך 2 הושלמו").filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: `סימון "${second}" כהושלמה` })).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ hasText: second }).getByText("מחר").first(),
  ).toBeVisible();
  await expect(page.getByText(/הושלמה ע"י את\/ה/)).toBeVisible();
  await openSection(page);
  for (const line of [`השלמת משימה: "${first}"`, `ביטול השלמה: "${first}"`]) {
    await expect(page.getByRole("listitem").getByText(line).first()).toBeVisible();
  }
  await openTab(page, "משימות");

  // rename and delete a task
  await page.getByRole("button", { name: `עריכה: "${second}"` }).click();
  await page.getByRole("textbox", { name: "שם המשימה" }).fill(`${second} (עודכן)`);
  await page.getByRole("button", { name: "שמירה" }).click();
  await expect(
    page.getByRole("checkbox", { name: `סימון "${second} (עודכן)" כהושלמה` }),
  ).toBeVisible();
  await page.getByRole("button", { name: `עריכה: "${second} (עודכן)"` }).click();
  await page.getByRole("button", { name: `מחיקה: "${second} (עודכן)"` }).click();
  await page.getByRole("button", { name: "כן, למחוק" }).click();
  await expect(page.getByText("1 מתוך 1 הושלמו").filter({ visible: true })).toBeVisible();

  await deleteOpenItem(page);
});
