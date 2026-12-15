import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 14ב: a daily task marked as a habit shows on /habits; doing it starts the streak. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("habits: a daily habit, done today, has a streak of one", async ({ page }, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  const title = `הרגל ${stamp}`;
  await login(page);
  await createIdea(page, `הרגלים ${stamp}`);
  const itemUrl = page.url();
  try {
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
    await page.getByText("עוד אפשרויות").click();
    await page.getByRole("combobox", { name: "חזרה" }).selectOption({ label: "יומי" });
    await page.getByRole("checkbox", { name: "הרגל: לעקוב אחרי רצף" }).check();
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` })).toBeVisible();

    await page.goto("/habits");
    await expect(page.getByRole("heading", { name: "הרגלים", level: 1 })).toBeVisible();
    const card = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: title, level: 2 }),
    });
    await expect(card).toContainText("מחכה להיום");
    await expect(card.getByTestId("habit-streak")).toHaveText("0 פעמים ברצף");
    await expect(
      card.getByRole("img", { name: new RegExp(`מפת השנה של "${title}"`) }),
    ).toBeVisible();

    await card.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }).click();
    await expect(card.getByTestId("habit-streak")).toHaveText("פעם אחת ברצף");
    await expect(card).toContainText("בוצע היום");
    await expect(card.getByRole("img")).toHaveAccessibleName(/בוצע ב־1 יום/);
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("habits: a new habit from the habits screen", async ({ page }, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  const item = `הרגלים חדשים ${stamp}`;
  const title = `הליכה ${stamp}`;
  await login(page);
  await createIdea(page, item);
  const itemUrl = page.url();
  try {
    await page.goto("/habits");
    await page.getByRole("button", { name: "הרגל חדש" }).first().click();
    const dialog = page.getByRole("dialog", { name: "הרגל חדש" });
    // no name: explained, nothing saved
    await dialog.getByRole("button", { name: "יצירת ההרגל" }).click();
    const name = dialog.getByRole("textbox", { name: "שם ההרגל" });
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await name.fill(title);
    await expect(dialog.getByRole("combobox", { name: "חזרה" })).toHaveValue("daily");
    await dialog.getByRole("combobox", { name: "פריט (לא חובה)" }).selectOption({ label: item });
    await dialog.getByRole("button", { name: "יצירת ההרגל" }).click();
    await expect(dialog).toBeHidden();
    const card = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: title, level: 2 }),
    });
    await expect(card).toContainText(item);
    await expect(card.getByTestId("habit-streak")).toHaveText("0 פעמים ברצף");
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});
