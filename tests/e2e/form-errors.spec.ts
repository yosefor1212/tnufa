import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab } from "./helpers";

/*
 * A validation error never clears what was typed: the message sits under its field
 * (aria-invalid, red frame), focus moves to it, and two or more errors get a summary on top.
 * Number fields offer to keep only the number when words were typed ("25 לידים").
 */
const save = (page: Page) => page.getByRole("button", { name: "שמירה", exact: true }).click();

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("goal: words in a number field keep everything", async ({ page }, info) => {
    await login(page);
    await createIdea(page, `טופס מטרה ${info.project.name} ${Date.now()}`);
    await openTab(page, "פרטים ומטרה");
    await page.getByRole("button", { name: "הוספת מטרה" }).click();
    await page.getByRole("textbox", { name: "המטרה" }).fill("100 לקוחות");
    await page.getByRole("textbox", { name: "יעד מספרי (לא חובה)" }).fill("100");
    await page.getByRole("textbox", { name: "יחידה (לא חובה)" }).fill("לקוחות");
    const current = page.getByRole("textbox", { name: "איפה אנחנו עכשיו" });
    await current.fill("25 לידים פוטנציאליים");
    await expect(page.getByText("מתוך 100 לקוחות")).toBeVisible();
    await save(page);

    await expect(current).toHaveAccessibleDescription(
      /בשדה "איפה אנחנו עכשיו" כותבים רק מספר, למשל 25\./,
    );
    await expect(current).toHaveAttribute("aria-invalid", "true");
    await expect(current).toBeFocused();
    await expect(current).toHaveValue("25 לידים פוטנציאליים");
    await expect(page.getByRole("textbox", { name: "המטרה" })).toHaveValue("100 לקוחות");
    await expect(page.getByRole("textbox", { name: "יעד מספרי (לא חובה)" })).toHaveValue("100");

    // keep only the number, and put the words in the note
    await page.getByRole("button", { name: "להשתמש רק ב־25" }).click();
    await expect(current).toHaveValue("25");
    await page.getByRole("textbox", { name: "הערה למצב (לא חובה)" }).fill("25 לידים פוטנציאליים");
    await save(page);
    await expect(page.getByText("25 מתוך 100 לקוחות")).toBeVisible();
    await expect(page.getByText("25 לידים פוטנציאליים", { exact: true })).toBeVisible();

    // the quick progress form keeps a bad value too
    const progress = page.getByRole("textbox", { name: "עדכון התקדמות" });
    await progress.fill("שלושים");
    await save(page);
    await expect(progress).toHaveValue("שלושים");
    await expect(progress).toHaveAttribute("aria-invalid", "true");

    // two errors: a summary on top
    await page.getByRole("button", { name: "עריכת המטרה" }).click();
    await page.getByRole("textbox", { name: "המטרה" }).fill("");
    await page.getByRole("textbox", { name: "יעד מספרי (לא חובה)" }).fill("הרבה");
    await save(page);
    await expect(page.getByRole("alert").filter({ hasText: "יש 2 שדות לתקן:" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "המטרה" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "יעד מספרי (לא חובה)" })).toHaveValue("הרבה");
    await page.getByRole("button", { name: "ביטול" }).click();
    await deleteOpenItem(page);
  });

  test("item, task, invite and quick add forms keep what was typed", async ({ page }, info) => {
    await login(page);
    // new item: no name, but a description
    await page.goto("/items");
    await page
      .getByRole("button", { name: /פריט חדש|הוספת הרעיון הראשון/ })
      .first()
      .click();
    await page.getByRole("textbox", { name: "תיאור קצר" }).fill("תיאור שנשאר");
    await page.getByRole("button", { name: "יצירה" }).click();
    const name = page.getByRole("textbox", { name: "שם", exact: true });
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription(/צריך למלא את השדה "שם"\./);
    await expect(page.getByRole("textbox", { name: "תיאור קצר" })).toHaveValue("תיאור שנשאר");
    const itemName = `טפסים ${info.project.name} ${Date.now()}`;
    await name.fill(itemName);
    await page.getByRole("button", { name: "יצירה" }).click();
    await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);

    // add task: no title, but a due date
    await page.getByText("עוד אפשרויות").click();
    await page.getByLabel("תאריך יעד (לא חובה)").fill("2030-01-01");
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("textbox", { name: "הוספת משימה" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await expect(page.getByLabel("תאריך יעד (לא חובה)")).toHaveValue("2030-01-01");

    // details: empty name, notes kept
    await openTab(page, "פרטים ומטרה");
    await page.getByRole("button", { name: "עריכה", exact: true }).click();
    await page.getByRole("textbox", { name: "שם", exact: true }).fill("");
    await page.getByRole("textbox", { name: "הערות" }).fill("הערות שנשארות");
    await save(page);
    await expect(page.getByRole("textbox", { name: "הערות" })).toHaveValue("הערות שנשארות");
    await expect(page.getByRole("textbox", { name: "שם", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "ביטול" }).click();

    // invite: a bad address stays in the field
    await openTab(page, "שיתוף");
    const email = page.getByRole("textbox", { name: "אימייל", exact: true });
    await email.fill("לא-כתובת");
    await page.getByRole("button", { name: "שליחת הזמנה" }).click();
    await expect(email).toHaveValue("לא-כתובת");
    await expect(email).toHaveAttribute("aria-invalid", "true");

    // quick add: a task without choosing an item keeps the title
    await page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true }).click();
    const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
    // 17ב: on an item page the task tab opens with that item; choose "no item" on purpose
    await expect(dialog.getByRole("tab", { name: "משימה", exact: true })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(dialog.getByRole("combobox", { name: "פריט" })).toHaveValue(/[0-9a-f-]{36}/);
    await dialog.getByRole("combobox", { name: "פריט" }).selectOption("");
    await dialog.getByRole("textbox", { name: "משימה", exact: true }).fill("משימה שנשארת");
    await dialog.getByRole("button", { name: "שמירה" }).click();
    await expect(dialog.getByRole("combobox")).toHaveAttribute("aria-invalid", "true");
    await expect(dialog.getByRole("textbox", { name: "משימה", exact: true })).toHaveValue(
      "משימה שנשארת",
    );
    await dialog.getByRole("button", { name: "סגירה" }).click();

    await deleteOpenItem(page);
  });

  test("settings keep what was typed and offer the number", async ({ page }) => {
    await login(page);
    await page.goto("/settings?section=account");
    const stuck = page.getByRole("textbox", { name: "אחרי כמה ימים בלי התקדמות להזכיר" });
    const original = await stuck.inputValue();
    await stuck.fill(`${Number(original) + 1}`);
    const focus = page.getByRole("textbox", { name: "כמה פריטים בעבודה במקביל" });
    await focus.fill("3 מיזמים");
    await expect(page.getByRole("button", { name: "להשתמש רק ב־3" })).toBeVisible();
    await page
      .locator("form", { has: focus })
      .getByRole("button", { name: "שמירה", exact: true })
      .click();
    await expect(focus).toHaveAttribute("aria-invalid", "true");
    await expect(focus).toHaveValue("3 מיזמים");
    await expect(stuck).toHaveValue(`${Number(original) + 1}`);
    await expect(page.getByText("ההגדרות נשמרו")).toHaveCount(0);
  });
});

test("sign-up and login keep what was typed", async ({ page }) => {
  await page.goto("/signup");
  await page.getByRole("textbox", { name: "שם תצוגה" }).fill("בודקת");
  await page.getByRole("textbox", { name: "אימייל" }).fill("someone@example.com");
  await page.getByLabel("סיסמה").fill("short");
  await page.getByRole("button", { name: "יצירת חשבון" }).click();
  await expect(page.getByLabel("סיסמה")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("textbox", { name: "שם תצוגה" })).toHaveValue("בודקת");
  await expect(page.getByRole("textbox", { name: "אימייל" })).toHaveValue("someone@example.com");

  await page.goto("/login");
  await page.getByRole("textbox", { name: "אימייל" }).fill("no-such-user@example.com");
  await page.getByLabel("סיסמה").fill("wrong-password-1");
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByRole("textbox", { name: "אימייל" })).toHaveValue(
    "no-such-user@example.com",
  );
});
