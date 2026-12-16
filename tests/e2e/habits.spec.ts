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
    await expect(dialog.getByRole("radio", { name: "פעם ביום" })).toBeChecked();
    // 17ז: an hour as a chip, added with the system picker and removed with ✕
    await dialog.getByRole("button", { name: "+ הוספת שעה" }).click();
    await dialog.getByLabel("שעה חדשה").fill("08:30");
    await dialog.getByRole("button", { name: "הוספה", exact: true }).click();
    await dialog.getByRole("button", { name: "08:30: הסרת השעה" }).click();
    await expect(dialog.getByRole("button", { name: "08:30: הסרת השעה" })).toHaveCount(0);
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

test('habits: a weekly target with +1 and "השבוע 1/3", on the habits screen and Today', async ({
  page,
}, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  const item = `יעד שבועי ${stamp}`;
  const title = `שחייה ${stamp}`;
  await login(page);
  await createIdea(page, item);
  const itemUrl = page.url();
  try {
    await page.goto("/habits");
    await page.getByRole("button", { name: "הרגל חדש" }).first().click();
    const dialog = page.getByRole("dialog", { name: "הרגל חדש" });
    await dialog.getByRole("textbox", { name: "שם ההרגל" }).fill(title);
    await dialog.getByText("כמה פעמים בשבוע", { exact: true }).click();
    const group = dialog.getByRole("group", { name: "כמה פעמים בשבוע" });
    await expect(group.locator("output")).toHaveText("3");
    await group.getByRole("button", { name: "יותר: כמה פעמים בשבוע" }).click();
    await group.getByRole("button", { name: "פחות: כמה פעמים בשבוע" }).click();
    await expect(group.locator("output")).toHaveText("3");
    await dialog.getByRole("combobox", { name: "פריט (לא חובה)" }).selectOption({ label: item });
    await dialog.getByRole("button", { name: "יצירת ההרגל" }).click();
    await expect(dialog).toBeHidden();
    const card = page.getByRole("listitem").filter({
      has: page.getByRole("heading", { name: title, level: 2 }),
    });
    await expect(card).toContainText("3 פעמים בשבוע");
    await expect(card.getByTestId("habit-progress")).toHaveText("השבוע 0/3");

    // Today shows it too, with the same +1
    await page.goto("/today");
    const today = page
      .getByRole("region", { name: "ההרגלים של היום" })
      .filter({ visible: true })
      .getByRole("listitem")
      .filter({ hasText: title });
    await expect(today.getByTestId("habit-progress")).toHaveText("השבוע 0/3");
    await today
      .getByRole("button", { name: new RegExp(`^\\+1: לסמן עוד פעם של "${title}"`) })
      .click();
    await expect(today).toHaveCount(0);

    await page.goto("/habits");
    await expect(card.getByTestId("habit-progress")).toHaveText("השבוע 1/3");
    await expect(card).toContainText("בוצע היום");
    await expect(card.getByTestId("habit-streak")).toHaveText("0 שבועות ברצף");
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});
