import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 12ד: dark colors. "Auto" follows the system; the accessibility menu can force light or dark.
 * Every screen stays AA in dark (axe, the same rules as a11y.spec).
 */
async function expectAccessible(page: Page, label: string) {
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  const summary = results.violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
  );
  expect.soft(summary, `dark ${label}: ${summary.join("\n")}`).toEqual([]);
}

const themeClass = (page: Page) => page.locator("html").getAttribute("class");

test("auto follows the system; the menu can force light or dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/login");
  await expectAccessible(page, "/login");
  await page.goto("/");
  await expectAccessible(page, "/");
  await page.goto("/pricing");
  await expectAccessible(page, "/pricing");

  // the system turns light: auto follows without a reload
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(() => themeClass(page)).not.toMatch(/theme-dark/);

  // forced dark stays after a reload, on a light system
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  const menu = page.getByRole("dialog", { name: "תפריט נגישות" });
  // 17ד: one tile steps through the colors: by the device → light → dark
  const colors = menu.getByRole("button", { name: /^צבעים:/ });
  await expect(colors).toHaveAccessibleName("צבעים: לפי המכשיר");
  await colors.click();
  await colors.click();
  await expect(colors).toHaveAccessibleName("צבעים: כהה");
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
  await page.waitForTimeout(400); // let the color transitions finish
  await expectAccessible(page, "accessibility menu");
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/theme-dark/);

  // forced light wins over a dark system
  await page.emulateMedia({ colorScheme: "dark" });
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  await colors.click(); // dark → by the device
  await colors.click(); // → light
  await expect(colors).toHaveAccessibleName("צבעים: בהיר");
  await expect.poll(() => themeClass(page)).not.toMatch(/theme-dark/);
  await colors.click(); // → dark
  await colors.click(); // → by the device
  await expect(colors).toHaveAccessibleName("צבעים: לפי המכשיר");
  await expect(page.locator("html")).toHaveClass(/theme-dark/);
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("every screen in dark colors", async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await login(page);
    await createIdea(page, `כהה ${info.project.name} ${Date.now()}`);
    const itemUrl = page.url();
    try {
      await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה בכהה");
      await page.getByRole("button", { name: "הוספה", exact: true }).click();
      await expect(
        page.getByRole("checkbox", { name: 'סימון "משימה בכהה" כהושלמה' }),
      ).toBeVisible();
      await expectAccessible(page, "item page");
      for (const path of [
        "/today",
        "/today/plan",
        "/calendar",
        "/calendar?view=week",
        "/items/board",
        "/focus",
        "/habits",
        "/items",
        "/ranking",
        "/ceo",
        "/planner",
        "/assistant",
        "/items/order",
        "/import",
        "/review",
        "/reports",
        "/help",
        "/settings",
        "/settings?section=account",
        "/settings?section=data",
        "/subscription",
      ]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await expectAccessible(page, path);
      }
      await page.getByRole("button", { name: "הוספה מהירה" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectAccessible(page, "quick add");
      await page.keyboard.press("Escape");
    } finally {
      await page.goto(itemUrl);
      await deleteOpenItem(page);
    }
  });
});
