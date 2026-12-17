import { expect, type Page } from "@playwright/test";

/** Confirmed test account for flows against a real Supabase project (never commit them). */
export const email = process.env.E2E_EMAIL;
export const password = process.env.E2E_PASSWORD;
export const hasAccount = Boolean(email && password);

/**
 * 17ז: the first visit to each screen offers its short tour. Tests mark them all as offered, so
 * the offer never covers what they click (screen-tours.spec.ts checks the offer itself).
 */
export async function skipScreenTours(page: Page) {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("tours-reset")) localStorage.setItem("tnufa-screen-tours", '"all"');
  });
}

export async function login(page: Page) {
  await skipScreenTours(page);
  await page.goto("/login");
  await page.getByLabel("אימייל").fill(email!);
  await page.getByLabel("סיסמה").fill(password!);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page).toHaveURL(/\/today$/);
  await dismissWelcome(page);
}

/** A new account sees the welcome once (saved in the profile): skip it so tests can go on. */
export async function dismissWelcome(page: Page) {
  await skipScreenTours(page);
  await page.evaluate(() => localStorage.setItem("tnufa-screen-tours", '"all"'));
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

/** Item page (17ב): opens one of its tabs ("משימות", "פרטים ומטרה", "שיתוף", "היסטוריה"). */
export async function openTab(page: Page, name: string) {
  const tab = page.getByRole("tab", { name: new RegExp(`^${name}( · .+)?$`) });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
}

/** Opens a folded part of the details tab ("מסמכים", "כספים", "מטרות נוספות", "אבני דרך"). */
export async function openFold(page: Page, title: string) {
  const button = page.getByRole("button", { name: new RegExp(`^${title}( · .+)?$`) });
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
}

/** Deletes the item whose page is open (owner only). */
export async function deleteOpenItem(page: Page) {
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "מחיקת הפריט" }).click();
  await page.getByRole("button", { name: "כן, למחוק לצמיתות" }).click();
  await expect(page).toHaveURL(/\/items$/);
}

/**
 * Opens a collapsed section ("שינויים בתקופה · 2") if it's closed. On the item page the history
 * is a tab (17ב): "היסטוריה" opens it.
 */
export async function openSection(page: Page, title = "היסטוריה") {
  if (title === "היסטוריה") return openTab(page, title);
  if (title === "בדיקת כדאיות") await openTab(page, "פרטים ומטרה");
  const button = page
    .getByRole("button", { name: new RegExp(`^${title}( · .+)?$`) })
    .and(page.locator("[aria-expanded]")); // not the header's "בדיקת כדאיות" button
  await expect(button).toBeVisible();
  if ((await button.getAttribute("aria-expanded")) === "false") await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
}

/** 18: on a phone the list filters sit in a sheet behind "סינון ומיון"; on a wide screen they are inline. */
export async function openFilters(page: Page) {
  const button = page.getByRole("button", { name: /^סינון ומיון/ });
  if ((page.viewportSize()?.width ?? 1024) >= 768) return;
  await expect(button).toBeVisible();
  // The click can land before hydration; retry until the sheet is really open.
  await expect(async () => {
    if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true", { timeout: 1500 });
  }).toPass({ timeout: 15_000 });
}
