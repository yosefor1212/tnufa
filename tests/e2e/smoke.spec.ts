import { expect, test, type Page } from "@playwright/test";

/** Smoke tests that need no database: public pages, redirects, layout. */

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("logged-out visitors are sent to login, keeping where they wanted to go", async ({ page }) => {
  await page.goto("/reports");
  await expect(page).toHaveURL(/\/login\?next=%2Freports$/);
  await expect(page.getByRole("heading", { name: "כניסה" })).toBeVisible();
});

test("login page is Hebrew, right-to-left and fits the screen", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await expect(page.getByRole("button", { name: "המשך עם Google" })).toBeVisible();
  await expect(page.getByLabel("אימייל")).toBeVisible();
  await expect(page.getByRole("link", { name: "שכחתי סיסמה" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  const fontSize = await page
    .getByLabel("אימייל")
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(fontSize).toBeGreaterThanOrEqual(16);
});

test("signup page links to terms and privacy", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByLabel("שם תצוגה")).toBeVisible();
  await page.getByRole("link", { name: "מדיניות הפרטיות" }).click();
  await expect(page.getByRole("heading", { name: "מדיניות פרטיות" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("forgot-password and terms pages are public", async ({ page }) => {
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "איפוס סיסמה" })).toBeVisible();
  await page.goto("/legal/terms");
  await expect(page.getByRole("heading", { name: "תנאי שימוש" })).toBeVisible();
});

test("broken email link shows a clear message", async ({ page }) => {
  await page.goto("/auth/callback?next=/today");
  await expect(page).toHaveURL(/\/login\?error=link/);
  await expect(page.getByText("הקישור לא תקין או שפג תוקפו")).toBeVisible();
});

test("auth callback never redirects outside the app", async ({ page }) => {
  await page.goto("/auth/callback?next=//evil.example.com");
  expect(new URL(page.url()).hostname).not.toContain("evil.example.com");
  await expect(page).toHaveURL(/\/login\?error=link/);
});

test("expired email link (error in the hash) explains and offers a new confirmation email", async ({
  page,
}) => {
  // This is how Supabase sends back a used/expired link: no code, error in the hash.
  await page.goto("/auth/callback?next=%2Ftoday#error=access_denied&error_code=otp_expired");
  await expect(page).toHaveURL(/\/login\?error=link/);
  await expect(page.getByText("הקישור כבר נוצל או שפג תוקפו")).toBeVisible();
  await expect(page.getByRole("button", { name: "שליחה חוזרת של מייל אישור" })).toBeVisible();
});

test("expired link reported in the query, and the 'email confirmed' notice", async ({ page }) => {
  await page.goto("/auth/callback?error=access_denied&error_code=otp_expired");
  await expect(page).toHaveURL(/\/login\?error=expired/);
  await expect(page.getByText("הקישור כבר נוצל או שפג תוקפו")).toBeVisible();
  await page.goto("/login?notice=confirmed");
  await expect(page.getByText("האימייל אושר!")).toBeVisible();
});

test("broken password-reset link leads back to requesting a new one", async ({ page }) => {
  await page.goto("/auth/callback?next=%2Freset-password");
  await expect(page).toHaveURL(/\/forgot-password\?error=link/);
  await expect(page.getByText("קישור האיפוס לא תקין")).toBeVisible();
});
