import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 9f, menu redone in 17ד: the accessibility button on every page (48px), a side panel
 * (not a modal) of tiles, Alt+A, Esc, focus back to the opener, settings on <html>, kept
 * after reload, reset; signed in, saved in the profile too. axe checks the panel in every state.
 */
const html = (page: Page) => page.locator("html");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectAccessible(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page })
    .include("[data-a11y-panel]")
    .withTags(TAGS)
    .analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
  );
  expect.soft(summary, `${label}: ${summary.join("\n")}`).toEqual([]);
}

/** On/off tiles: [name, class on <html>]. */
const TOGGLES: [string, string][] = [
  ["ניגודיות גבוהה", "a11y-contrast"],
  ["הדגשת קישורים", "a11y-links"],
  ["גופן קריא", "a11y-readable"],
  ["ריווח טקסט", "a11y-spacing"],
  ["גובה שורה", "a11y-line-height"],
  ["יישור טקסט לימין", "a11y-align"],
  ["עצירת אנימציות", "a11y-no-motion"],
  ["הסתרת תמונות", "a11y-hide-images"],
  ["סמן גדול", "a11y-big-cursor"],
  ["סרגל קריאה", "a11y-reading-bar"],
  ["הדגשת מיקוד מקלדת", "a11y-focus"],
];

test("accessibility button on the login page", async ({ page }) => {
  await page.goto("/login");
  const button = page.getByRole("button", { name: "תפריט נגישות" });
  await expect(button).toBeVisible();
  const box = await button.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44); // 17י: 44px (was 48)
  expect(box?.height).toBeGreaterThanOrEqual(44);

  // keyboard: Enter opens the side panel, focus moves into it; Esc closes, focus comes back
  await button.focus();
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "תפריט נגישות" });
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute("aria-modal", "true");
  await expect(panel.getByRole("button", { name: "סגירה של תפריט הנגישות" })).toBeFocused();
  await expectAccessible(page, "panel, nothing on");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();

  // Alt+A opens and closes it from anywhere
  await page.keyboard.press("Alt+KeyA");
  await expect(panel).toBeVisible();
  await page.keyboard.press("Alt+KeyA");
  await expect(panel).toBeHidden();
  await button.click();

  // text size: four steps, the state is in the name and on the tile
  const size = panel.getByRole("button", { name: /^גודל טקסט:/ });
  await expect(size).toHaveAccessibleName("גודל טקסט: רגיל");
  for (const [label, cls] of [
    ["125%", "a11y-text-1"],
    ["150%", "a11y-text-2"],
    ["200%", "a11y-text-3"],
  ]) {
    await size.click();
    await expect(size).toHaveAccessibleName(`גודל טקסט: ${label}`);
    await expect(html(page)).toHaveClass(new RegExp(cls));
    await expectAccessible(page, `panel, text ${label}`);
  }
  await size.click();
  await expect(html(page)).not.toHaveClass(/a11y-text/);

  // saturation: reduced, then grayscale
  const sat = panel.getByRole("button", { name: /^רוויית צבעים:/ });
  await sat.click();
  await expect(html(page)).toHaveClass(/a11y-sat-low/);
  await expectAccessible(page, "panel, saturation reduced");
  await sat.click();
  await expect(sat).toHaveAccessibleName("רוויית צבעים: גווני אפור");
  await expect(html(page)).toHaveClass(/a11y-sat-gray/);
  await expectAccessible(page, "panel, grayscale");

  // every on/off tile: pressed, its class on the page, and the panel still passes axe
  for (const [name, cls] of TOGGLES) {
    const tile = panel.getByRole("button", { name: new RegExp(`^${name}:`) });
    await expect(tile).toHaveAccessibleName(`${name}: כבוי`);
    await tile.click();
    await expect(tile).toHaveAttribute("aria-pressed", "true");
    await expect(tile).toHaveAccessibleName(`${name}: פעיל`);
    await expect(html(page)).toHaveClass(new RegExp(cls));
    await expectAccessible(page, `panel, ${name}`);
  }
  await expect(page.locator("[data-reading-bar]")).toBeAttached();
  await expect(panel.getByRole("status")).toContainText("ניגודיות גבוהה");

  // the bigger menu, and dark colors with everything on
  await panel.getByRole("checkbox", { name: "תפריט מוגדל" }).check();
  await expectAccessible(page, "panel, bigger menu");
  const colors = panel.getByRole("button", { name: /^צבעים:/ });
  await colors.click();
  await colors.click();
  await expect(html(page)).toHaveClass(/theme-dark/);
  await page.waitForTimeout(400); // color transitions
  await expectAccessible(page, "panel, dark, everything on");

  await expect(panel.getByRole("link", { name: "הצהרת נגישות" })).toHaveAttribute(
    "href",
    "/legal/accessibility",
  );
  await expect(panel.getByRole("link", { name: "פנייה לרכז הנגישות" })).toHaveAttribute(
    "href",
    /^mailto:/,
  );
  await expect(panel.getByRole("link", { name: "טלפון: 050-6322110" })).toHaveAttribute(
    "href",
    "tel:+972506322110",
  );

  // kept on the device, applied before the page shows
  await page.reload();
  await expect(html(page)).toHaveClass(/a11y-spacing/);
  await expect(html(page)).toHaveClass(/a11y-sat-gray/);

  // signup has it too; reset clears everything (the menu's own size stays)
  await page.goto("/signup");
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  await panel.getByRole("button", { name: "איפוס כל ההתאמות" }).click();
  await expect(html(page)).not.toHaveClass(/a11y-|theme-dark/);
  await expect(panel.getByRole("status")).toHaveText("אין התאמות פעילות.");
  await expect(panel.getByRole("checkbox", { name: "תפריט מוגדל" })).toBeChecked();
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
    const panel = page.getByRole("dialog", { name: "תפריט נגישות" });
    const links = panel.getByRole("button", { name: /^הדגשת קישורים:/ });
    if ((await links.getAttribute("aria-pressed")) !== "true") await links.click();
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
      .getByRole("dialog", { name: "תפריט נגישות" })
      .getByRole("button", { name: "איפוס כל ההתאמות" })
      .click();
    await expect(html(page2)).not.toHaveClass(/a11y-/);
    await page2.waitForTimeout(1500);
    await other.close();
  });
});
