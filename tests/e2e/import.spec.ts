import { expect, test, type Locator, type Page } from "@playwright/test";
import writeExcelFile from "write-excel-file/node";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 1 part 3: importing tasks from a file into an existing item. Preview first; duplicates and
 * history (rows the file says were done) are skipped and never become "done"; nothing is saved
 * before the approval.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

/** Picks the file; retried because a change before the page is interactive is lost. */
async function upload(page: Page, name: string, mimeType: string, content: string, seen: Locator) {
  await expect(async () => {
    await page
      .getByLabel(/^קובץ לייבוא/)
      .setInputFiles({ name, mimeType, buffer: Buffer.from(content) });
    await expect(seen.first()).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 15_000 });
}

test("import a CSV: preview, skip duplicates and history, edit, approve", async ({
  page,
}, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `ייבוא ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  const list = page.getByRole("list", { name: "משימות" });
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill("כבר קיימת");
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(list.getByText("כבר קיימת")).toBeVisible();

  try {
    await page.goto("/import");
    await expect(page.getByRole("heading", { level: 1, name: "ייבוא משימות" })).toBeVisible();
    await page.getByLabel("לאיזה פריט להוסיף את המשימות").selectOption({ label: name });

    const rows = page.getByRole("list", { name: "מה ייכנס" }).getByRole("listitem");
    const csv = [
      "משימה,תאריך,דחיפות,בוצע",
      "משימה חדשה א,2031-01-05,דחוף,",
      "  כבר   קיימת ,,,",
      "משימה ישנה,2020-01-01,,כן",
      "משימה עם תאריך שבור,מתישהו,,",
      "משימה חדשה ב,,,",
    ].join("\n");
    await upload(page, "tasks.csv", "text/csv", csv, rows);

    await expect(rows).toHaveCount(5);
    await expect(rows.nth(0)).toContainText("חדשה · דחוף");
    await expect(rows.nth(1)).toContainText("כפולה: כבר קיימת");
    await expect(rows.nth(2)).toContainText("היסטוריה: לא תיובא");
    await expect(rows.nth(3)).toContainText("תאריך לא תקין");
    await expect(rows.nth(4)).toContainText("חדשה");

    // fix the broken date by clearing it, and switch the last row off
    await rows
      .nth(3)
      .getByLabel(/^תאריך/)
      .fill("2031-02-02");
    await expect(rows.nth(3)).toContainText("חדשה");
    await rows.nth(4).getByRole("checkbox").uncheck();
    await expect(rows.nth(4)).toContainText("לא נבחרה");

    // nothing saved yet
    await page.goto(itemUrl);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(list.getByText("משימה חדשה א")).toHaveCount(0);

    await page.goto("/import");
    await page.getByLabel("לאיזה פריט להוסיף את המשימות").selectOption({ label: name });
    await upload(page, "tasks.csv", "text/csv", csv, rows);
    await expect(rows).toHaveCount(5);
    await rows.nth(4).getByRole("checkbox").uncheck();
    await page.getByRole("button", { name: "ייבוא משימה אחת" }).click();
    await expect(page.getByRole("status").filter({ hasText: "יובאה משימה אחת" })).toBeVisible();

    await page.goto(itemUrl);
    await expect(list.getByText("משימה חדשה א")).toBeVisible();
    await expect(list.getByText("משימה ישנה")).toHaveCount(0);
    // history is not counted as done
    await expect(page.getByRole("checkbox", { name: /ביטול ההשלמה של "משימה ישנה"/ })).toHaveCount(
      0,
    );
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("import a JSON file with English headers; a second import adds nothing twice", async ({
  page,
}, info) => {
  const name = `ייבוא JSON ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    const json = JSON.stringify({
      tasks: [{ title: "json one", due: "2031-03-03" }, { title: "json two" }],
    });
    for (const round of [1, 2]) {
      await page.goto("/import");
      await page.getByLabel("לאיזה פריט להוסיף את המשימות").selectOption({ label: name });
      const rows = page.getByRole("list", { name: "מה ייכנס" }).getByRole("listitem");
      await upload(page, "tasks.json", "application/json", json, rows);
      await expect(rows).toHaveCount(2);
      if (round === 1) {
        await page.getByRole("button", { name: "ייבוא 2 משימות" }).click();
        await expect(page.getByRole("status").filter({ hasText: "יובאו 2 משימות" })).toBeVisible();
      } else {
        await expect(rows.first()).toContainText("כפולה: כבר קיימת");
        await expect(page.getByRole("button", { name: "אין מה לייבא" })).toBeDisabled();
      }
    }
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("import an Excel file (xlsx) with a date cell", async ({ page }, info) => {
  const name = `ייבוא אקסל ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    const file = await writeExcelFile([
      [{ value: "משימה" }, { value: "תאריך" }],
      [
        { value: "משימת אקסל" },
        { value: new Date(Date.UTC(2031, 4, 6)), type: Date, format: "yyyy-mm-dd" },
      ],
    ]).toBuffer();
    await page.goto("/import");
    await page.getByLabel("לאיזה פריט להוסיף את המשימות").selectOption({ label: name });
    const rows = page.getByRole("list", { name: "מה ייכנס" }).getByRole("listitem");
    await expect(async () => {
      await page.getByLabel(/^קובץ לייבוא/).setInputFiles({
        name: "tasks.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: file,
      });
      await expect(rows.first()).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
    await expect(rows).toHaveCount(1);
    await expect(rows.first().getByLabel(/^תאריך/)).toHaveValue("2031-05-06");
    await page.getByRole("button", { name: "ייבוא משימה אחת" }).click();
    await expect(page.getByRole("status").filter({ hasText: "יובאה משימה אחת" })).toBeVisible();
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("a file without a title column is explained", async ({ page }) => {
  await login(page);
  await page.goto("/import");
  const items = page.getByLabel("לאיזה פריט להוסיף את המשימות");
  test.skip((await items.count()) === 0, "needs an item");
  await upload(page, "x.csv", "text/csv", "a,b\n1,2\n", page.getByText(/לא מצאתי עמודה בשם/));
  await expect(page.getByText(/לא מצאתי עמודה בשם/)).toBeVisible();
});

test("import pasted text (a ChatGPT list): preview first, then approve", async ({ page }, info) => {
  const name = `ייבוא טקסט ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.goto("/import");
    await page.getByLabel("לאיזה פריט להוסיף את המשימות").selectOption({ label: name });
    const rows = page.getByRole("list", { name: "מה ייכנס" }).getByRole("listitem");
    const text = [
      "ChatGPT said:",
      "הנה תוכנית קצרה:",
      "1. לרשום דומיין טקסט",
      "2. לפתוח חשבון עסקי טקסט",
      "- [x] כבר שאלתי חבר",
    ].join("\n");
    await expect(async () => {
      await page.getByLabel(/^או הדבק טקסט/).fill(text);
      await page.getByRole("button", { name: "קריאת הטקסט" }).click();
      await expect(rows.first()).toBeVisible({ timeout: 2000 });
    }).toPass({ timeout: 15_000 });
    await expect(rows).toHaveCount(3);
    await expect(rows.nth(0)).toContainText("חדשה");
    await expect(rows.nth(2)).toContainText("היסטוריה: לא תיובא");
    await page.getByRole("button", { name: "ייבוא 2 משימות" }).click();
    await expect(page.getByRole("status").filter({ hasText: "יובאו 2 משימות" })).toBeVisible();
    await page.goto(itemUrl);
    await expect(page.getByText("לרשום דומיין טקסט").first()).toBeVisible();
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});
