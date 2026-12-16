import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openFilters, openTab } from "./helpers";

/*
 * Stage 1 (18): projects inside an item, my manual importance order, "בפוקוס עכשיו", "לא רלוונטי",
 * and the phone's single "סינון ומיון" button.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

async function removeItem(page: Page, name: string) {
  await page.goto("/items");
  await page.getByRole("heading", { name, level: 2 }).first().click();
  await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
  await deleteOpenItem(page);
}

test("manual importance order and focus now", async ({ page }, info) => {
  const stamp = `${info.project.name}${Date.now()}`;
  const a = `סדר א ${stamp}`;
  const b = `סדר ב ${stamp}`;
  await login(page);
  await createIdea(page, a);
  await createIdea(page, b);
  try {
    await page.goto("/items/order");
    await expect(page.getByRole("heading", { name: "סדר חשיבות", level: 1 })).toBeVisible();
    const list = page.getByRole("list", { name: "פריטים לפי חשיבות" });
    const names = async () =>
      (await list.locator("p.font-semibold").allTextContents()).map((s) => s.trim());
    await expect(list.getByText(b)).toBeVisible();
    // Move B above A with the arrows (the accessible way), then reload: it was saved.
    for (let i = 0; i < 40 && (await names()).indexOf(b) > (await names()).indexOf(a); i++) {
      await page.getByRole("button", { name: `הזזה למעלה: ${b}` }).click();
      await page.waitForTimeout(150);
    }
    await expect(page.getByText("הסדר נשמר")).toBeVisible();
    await page.reload();
    await expect(list.getByText(b)).toBeVisible();
    const after = (await list.locator("p.font-semibold").allTextContents()).map((s) => s.trim());
    expect(after.indexOf(b)).toBeLessThan(after.indexOf(a));
    // The main list follows the same order.
    await page.goto("/items");
    await expect(page.getByRole("heading", { name: b, level: 2 })).toBeVisible();
    const titles = (await page.getByRole("heading", { level: 2 }).allTextContents()).map((s) =>
      s.trim(),
    );
    expect(titles.indexOf(b)).toBeLessThan(titles.indexOf(a));

    // Focus now: A jumps to the top and shows its badge.
    await page.getByRole("heading", { name: a, level: 2 }).click();
    await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
    await openTab(page, "פרטים ומטרה");
    await page.getByRole("button", { name: "הכניסו לפוקוס" }).click();
    await expect(page.getByText("בפוקוס עכשיו").first()).toBeVisible();
    await page.goto("/items");
    await expect(page.getByRole("heading", { name: b, level: 2 })).toBeVisible();
    const focused = (await page.getByRole("heading", { level: 2 }).allTextContents()).map((s) =>
      s.trim(),
    );
    expect(focused.indexOf(a)).toBeLessThan(focused.indexOf(b));
    await expect(
      page.getByRole("link", { name: new RegExp(a) }).getByText("בפוקוס עכשיו"),
    ).toBeVisible();
  } finally {
    await removeItem(page, a);
    await removeItem(page, b);
  }
});

test("not relevant: leaves the lists, comes back", async ({ page }, info) => {
  const name = `פריט ישן ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const url = page.url();
  try {
    await openTab(page, "פרטים ומטרה");
    await page.getByRole("button", { name: "לא רלוונטי", exact: true }).click();
    await expect(page.getByText("מסומן ״לא רלוונטי״")).toBeVisible();
    await page.goto("/items");
    await expect(page.getByRole("heading", { name, level: 2 })).toHaveCount(0);
    await page.goto("/items?view=archive");
    const card = page.getByRole("link", { name: new RegExp(name) });
    await expect(card.getByText("לא רלוונטי")).toBeVisible();
    await page.goto(url);
    await openTab(page, "פרטים ומטרה");
    await page.getByRole("button", { name: "החזרה לפעילים" }).click();
    await expect(page.getByRole("button", { name: "לא רלוונטי", exact: true })).toBeVisible();
    await page.goto("/items");
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  } finally {
    await page.goto(url);
    await deleteOpenItem(page);
  }
});

test("projects: a new project, a task in it, grouped by project", async ({ page }, info) => {
  const name = `עסק עם חלקים ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("button", { name: /^פרויקטים · / }).click();
    await page.getByRole("textbox", { name: "פרויקט חדש" }).fill("שיווק");
    await page.getByRole("button", { name: "הוספת פרויקט" }).click();
    await expect(page.getByRole("heading", { name: /^שיווק/, level: 3 })).toBeVisible();
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה לשיווק");
    await page.getByText("עוד אפשרויות").click();
    await page.getByLabel("פרויקט", { exact: true }).selectOption({ label: "שיווק" });
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    const section = page.getByRole("region", { name: "שיווק" });
    await expect(section.getByText("משימה לשיווק")).toBeVisible();
    // The same name twice is refused.
    await page.getByRole("textbox", { name: "פרויקט חדש" }).fill("שיווק");
    await page.getByRole("button", { name: "הוספת פרויקט" }).click();
    await expect(page.locator("#project_name-error")).toContainText("כבר יש פרויקט בשם הזה");
  } finally {
    await deleteOpenItem(page);
  }
});

test("phone: one 'סינון ומיון' button, active filters as chips", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "phone only");
  const name = `סינון ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.goto("/items");
    await expect(page.getByRole("combobox", { name: "סוג", exact: true })).toBeHidden();
    await openFilters(page);
    await page.getByRole("combobox", { name: "סוג", exact: true }).selectOption("business");
    await expect(page).toHaveURL(/type=business/);
    await expect(page.getByRole("button", { name: /^סינון ומיון/ })).toBeVisible();
    const chip = page.getByRole("link", { name: /הסרת סינון: סוג: עסק/ });
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(page).not.toHaveURL(/type=/);
  } finally {
    await removeItem(page, name);
  }
});
