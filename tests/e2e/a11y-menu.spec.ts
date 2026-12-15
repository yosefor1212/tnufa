import { expect, test, type Page } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 9f: the accessibility button on every page (login and signup too): 44px, keyboard,
 * settings on <html>, kept after reload, reset; signed in, saved in the profile too.
 */
const html = (page: Page) => page.locator("html");

test("accessibility button on the login page", async ({ page }, info) => {
  await page.goto("/login");
  const button = page.getByRole("button", { name: "תפריט נגישות" });
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);

  // keyboard: focus and Enter open the panel
  await button.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "נגישות" });
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "גדול מאוד" }).click();
  await expect(panel.getByRole("button", { name: "גדול מאוד" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  for (const name of [
    "ניגודיות גבוהה",
    "הדגשת קישורים",
    "גופן קריא",
    "עצירת אנימציות",
    "ריווח שורות גדול",
  ]) {
    await panel.getByRole("switch", { name }).click();
    await expect(panel.getByRole("switch", { name })).toHaveAttribute("aria-checked", "true");
  }
  await expect(html(page)).toHaveClass(/a11y-text-2/);
  await expect(html(page)).toHaveClass(/a11y-contrast/);
  await expect(html(page)).toHaveClass(/a11y-links/);
  await expect(html(page)).toHaveClass(/a11y-readable/);
  await expect(html(page)).toHaveClass(/a11y-no-motion/);
  await expect(html(page)).toHaveClass(/a11y-spacing/);
  await expect(panel.getByRole("link", { name: "הצהרת נגישות" })).toHaveAttribute(
    "href",
    "/legal/accessibility",
  );
  await expect(panel.getByRole("link", { name: "פנייה לרכז הנגישות" })).toHaveAttribute(
    "href",
    /^mailto:/,
  );

  // kept on the device, applied before the page shows
  await page.reload();
  await expect(html(page)).toHaveClass(/a11y-text-2/);
  await expect(html(page)).toHaveClass(/a11y-spacing/);

  // signup has it too; reset clears everything
  await page.goto("/signup");
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  await page
    .getByRole("dialog", { name: "נגישות" })
    .getByRole("button", { name: "איפוס הגדרות" })
    .click();
  await expect(html(page)).not.toHaveClass(/a11y-/);
  void info;
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("on mobile it sits above the bottom bar; settings follow the account", async ({
    page,
    browser,
  }, info) => {
    await login(page);
    const button = page.getByRole("button", { name: "תפריט נגישות" });
    if (info.project.name === "iphone") {
      const nav = page.getByRole("navigation", { name: "ניווט ראשי" }).filter({ visible: true });
      const [b, n] = await Promise.all([button.boundingBox(), nav.boundingBox()]);
      expect((b?.y ?? 0) + (b?.height ?? 0)).toBeLessThanOrEqual(n?.y ?? 0);
      // the profile part runs once (desktop): both projects share the account
      return;
    }
    await button.click();
    const panel = page.getByRole("dialog", { name: "נגישות" });
    const links = panel.getByRole("switch", { name: "הדגשת קישורים" });
    if ((await links.getAttribute("aria-checked")) !== "true") await links.click();
    await expect(html(page)).toHaveClass(/a11y-links/);
    await page.waitForTimeout(1500); // the profile save

    // a new device (empty storage): the profile's settings come back after login
    const other = await browser.newContext({ ...info.project.use });
    const page2 = await other.newPage();
    await login(page2);
    await expect(html(page2)).toHaveClass(/a11y-links/);

    // reset (here and in the profile)
    await page2.getByRole("button", { name: "תפריט נגישות" }).click();
    await page2
      .getByRole("dialog", { name: "נגישות" })
      .getByRole("button", { name: "איפוס הגדרות" })
      .click();
    await expect(html(page2)).not.toHaveClass(/a11y-/);
    await page2.waitForTimeout(1500);
    await other.close();
  });
});
