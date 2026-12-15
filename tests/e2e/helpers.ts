import { expect, type Page } from "@playwright/test";

/** Confirmed test account for flows against a real Supabase project (never commit them). */
export const email = process.env.E2E_EMAIL;
export const password = process.env.E2E_PASSWORD;
export const hasAccount = Boolean(email && password);

export async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("אימייל").fill(email!);
  await page.getByLabel("סיסמה").fill(password!);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
  await dismissWelcome(page);
}

/** A new account sees the welcome once (saved in the profile): skip it so tests can go on. */
export async function dismissWelcome(page: Page) {
  const marker = page.locator("[data-onboarding]");
  await marker.waitFor({ state: "attached" });
  if ((await marker.getAttribute("data-onboarding")) === "welcome") {
    await page.getByRole("button", { name: "דילוג" }).click();
    await expect(marker).toHaveAttribute("data-onboarding", "none");
    // Saving "seen" runs in the background: wait until the server has it, or the next page
    // (or a test running in parallel on the same new account) shows the welcome again.
    await expect(async () => {
      await page.reload();
      await marker.waitFor({ state: "attached" });
      expect(await marker.getAttribute("data-onboarding")).toBe("none");
    }).toPass({ timeout: 10_000 });
  }
}

/** Creates an idea and leaves the page on it. */
export async function createIdea(page: Page, name: string) {
  await page.goto("/items");
  await page
    .getByRole("button", { name: /פריט חדש|הוספת הרעיון הראשון/ })
    .first()
    .click();
  await page.getByRole("textbox", { name: "שם", exact: true }).fill(name);
  await page.getByRole("button", { name: "יצירה" }).click();
  await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
}

/** Deletes the item whose page is open (owner only). */
export async function deleteOpenItem(page: Page) {
  await page.getByRole("button", { name: "מחיקת הפריט" }).click();
  await page.getByRole("button", { name: "כן, למחוק לצמיתות" }).click();
  await expect(page).toHaveURL(/\/items$/);
}

/** Opens a collapsed section ("היסטוריה · 3", "שינויים בתקופה · 2") if it's closed. */
export async function openSection(page: Page, title = "היסטוריה") {
  const button = page.getByRole("button", { name: new RegExp(`^${title}( · .+)?$`) });
  await expect(button).toBeVisible();
  if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
}
