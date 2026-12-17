import { expect, test, type Page } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 7: PWA and mobile (acceptance 13) and the focus alert (acceptance 9).
 * The public part runs always; the rest needs E2E_EMAIL / E2E_PASSWORD.
 */

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("manifest, icons and service worker are served", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.ok()).toBe(true);
  const manifest = await res.json();
  expect(manifest).toMatchObject({
    short_name: "תנופה",
    lang: "he",
    dir: "rtl",
    display: "standalone",
    start_url: "/today",
  });
  const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
  expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
  for (const icon of manifest.icons as { src: string }[]) {
    expect((await request.get(icon.src)).ok()).toBe(true);
  }
  expect((await request.get("/apple-icon.png")).ok()).toBe(true);
  expect((await request.get("/sw.js")).ok()).toBe(true);
  expect((await request.get("/offline.html")).ok()).toBe(true);
});

test("public pages have no horizontal scroll and link the manifest", async ({ page }) => {
  for (const path of ["/login", "/signup", "/forgot-password", "/legal/privacy", "/legal/terms"]) {
    await page.goto(path);
    await expectNoHorizontalScroll(page);
  }
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1);
});

test("offline: a navigation shows the offline page", async ({ page, context }) => {
  await page.goto("/login");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true);
  await context.setOffline(true);
  await page.goto("/today").catch(() => {});
  await expect(page.getByRole("heading", { name: "אין חיבור לאינטרנט" })).toBeVisible();
  await context.setOffline(false);
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("iPhone: every screen fits and the bottom navigation works", async ({ page }, info) => {
    test.skip(info.project.name !== "iphone", "iPhone layout only");
    await login(page);
    const nav = page.getByRole("navigation", { name: "ניווט ראשי" }).filter({ visible: true });
    await expectNoHorizontalScroll(page);
    // 17ו: היום · יומן · [+] · פריטים · עוד, every one with a word
    await nav.getByRole("link", { name: "פריטים", exact: true }).click();
    await expect(page).toHaveURL(/\/items$/);
    await expectNoHorizontalScroll(page);
    await nav.getByRole("link", { name: "יומן" }).click();
    await expect(page).toHaveURL(/\/calendar/);
    await expectNoHorizontalScroll(page);
    await nav.getByRole("link", { name: "היום" }).click();
    await expect(page).toHaveURL(/\/today$/);
    // "עוד": every other screen, and the accessibility menu
    const more = page.getByRole("dialog", { name: "עוד מסכים" });
    for (const [name, url] of [
      ["טיימר ריכוז", /\/focus/],
      ["הרגלים", /\/habits/],
      ["דוחות", /\/reports/],
      ["סיכום שבועי", /\/review/],
      ["מסך מנכ״ל", /\/ceo/],
      ["תכנון שבועי וחודשי", /\/planner/],
      ["עוזר AI", /\/assistant/],
      ["איזה רעיון הכי שווה", /\/ranking/],
      ["איך משתמשים", /\/help/],
    ] as const) {
      await nav.getByRole("button", { name: "עוד" }).click();
      await more.getByRole("link", { name }).click();
      await expect(page).toHaveURL(url);
      await expectNoHorizontalScroll(page);
    }
    await nav.getByRole("button", { name: "עוד" }).click();
    await more.getByRole("button", { name: "נגישות" }).click();
    await expect(page.getByRole("dialog", { name: "תפריט נגישות" })).toBeVisible();
    await page.keyboard.press("Escape");
    await nav.getByRole("button", { name: "עוד" }).click();
    await more.getByRole("link", { name: "הגדרות" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    // 17ז: on a phone, settings are a list of groups; a group opens as its own screen
    const groups = page.getByRole("navigation", { name: "קבוצות הגדרות" });
    await groups.getByRole("link", { name: /^עזרה ומידע משפטי/ }).click();
    await expect(page.getByRole("heading", { name: "התקנה במסך הבית" })).toBeVisible();
    await expect(groups).toBeHidden();
    await page.getByRole("link", { name: "→ כל ההגדרות" }).click();
    await expect(groups).toBeVisible();
    await expectNoHorizontalScroll(page);
    // the quick-add "+" sits in the middle of the bottom navigation
    await expect(nav.getByRole("button", { name: "הוספה מהירה" })).toBeVisible();
  });
});
