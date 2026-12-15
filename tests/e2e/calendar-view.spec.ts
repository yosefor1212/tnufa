import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 13א: the day/week calendar: drag a task to another hour, move one with the button, the list. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

async function quickTask(page: Page, text: string) {
  await page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true }).click();
  const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
  await dialog.getByRole("tab", { name: "משימה לפריט קיים" }).click();
  await dialog.getByRole("textbox", { name: "משימה" }).fill(text);
  await expect(dialog.getByRole("combobox", { name: "פריט" })).toHaveValue(/[0-9a-f-]{36}/);
  await dialog.getByRole("button", { name: "שמירה" }).click();
  await expect(page.getByRole("status").filter({ hasText: "המשימה נשמרה" })).toBeVisible();
}

test("calendar: drag, move with the button, week and list", async ({ page }, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")}${Date.now()}`;
  // the two projects share the account: different hours, so their tasks don't sit side by side
  const [h1, h2] = info.project.name === "desktop" ? [10, 12] : [14, 16];
  const item = `יומן${stamp}`;
  const timed = `פגישת ${stamp}`;
  const loose = `בלי יום ${stamp}`;
  await login(page);
  await createIdea(page, item);
  const itemUrl = page.url();
  await quickTask(page, `היום ב-${h1}:00 ${timed} ${item}`);
  await quickTask(page, `${loose} ${item}`);

  await page.goto("/calendar");
  await expect(page.getByRole("heading", { name: "יומן", level: 1 })).toBeVisible();
  const chip = page.locator("[data-task-id]").filter({ hasText: timed });
  await expect(chip).toContainText(`${h1}:00`);

  // drag to 12:00 on the same day (two hours down, still on the screen)
  await chip.evaluate((el) => el.scrollIntoView({ block: "center" }));
  const column = page.locator('[data-drop-zone="timed"]').first();
  const box = (await column.boundingBox())!;
  const from = (await chip.boundingBox())!;
  const grid = await page.evaluate(() => {
    const first = document.querySelector('[data-drop-zone="timed"]')!.previousElementSibling;
    return first?.textContent ?? "";
  });
  const startHour = Number(/(\d{2}):00/.exec(grid)?.[1] ?? 8);
  const y = box.y + (h2 * 60 - startHour * 60) * 1.2 + 4;
  await page.mouse.move(from.x + from.width - 12, from.y + 8);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width - 12, from.y + 40, { steps: 4 });
  await page.mouse.move(from.x + from.width - 12, y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText(/הועברה ל־/)).toBeVisible();
  await expect(chip).toContainText(`${h2}:00`);
  await page.reload();
  await expect(chip).toContainText(`${h2}:00`);

  // the button: to tomorrow, 09:30
  // (the free text keeps the item's name in the title)
  await chip.getByRole("button", { name: /^העברה: / }).click();
  const dialog = page.getByRole("dialog", { name: /^העברת / });
  const tomorrow = await dialog
    .getByLabel("יום")
    .inputValue()
    .then((d) => {
      const t = new Date(`${d}T12:00:00Z`);
      t.setUTCDate(t.getUTCDate() + 1);
      return t.toISOString().slice(0, 10);
    });
  await dialog.getByLabel("יום").fill(tomorrow);
  await dialog.getByLabel("שעה (לא חובה)").fill("09:30");
  await dialog.getByRole("button", { name: "העברה" }).click();
  await expect(dialog).toBeHidden();
  await expect(chip).toHaveCount(0); // not today any more

  // the week shows it; the list too
  await page.getByRole("navigation", { name: "תצוגה" }).getByRole("link", { name: "שבוע" }).click();
  await expect(page).toHaveURL(/view=week/);
  const nextWeek = page.getByRole("link", { name: "השבוע הבא" });
  if (!(await chip.count())) await nextWeek.click(); // today was the last day of the week
  await expect(chip).toContainText("09:30");
  await page.getByRole("button", { name: "תצוגת רשימה" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: timed })).toContainText("09:30");
  await page.getByRole("button", { name: "תצוגת יומן" }).click();

  // a task without a day, from the tray, with the button
  await page.getByRole("main").getByRole("link", { name: "היום", exact: true }).click();
  const tray = page.getByRole("region", { name: /משימות בלי יום/ });
  await tray
    .locator("[data-task-id]")
    .filter({ hasText: loose })
    .getByRole("button", { name: /^העברה: / })
    .click();
  await page.getByRole("dialog").getByLabel("שעה (לא חובה)").fill("16:00");
  await page.getByRole("dialog").getByRole("button", { name: "העברה" }).click();
  await expect(
    page.locator('[data-drop-zone="timed"] [data-task-id]').filter({ hasText: loose }),
  ).toContainText("16:00");

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
