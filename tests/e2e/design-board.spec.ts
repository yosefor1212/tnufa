import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 0 (design board): the preview page opens, has no overflow, every button is at least 44px.
 * With BOARD_SHOTS=<dir> it also saves the screenshots for approval.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("design board renders, no sideways scroll, buttons >= 44px", async ({ page }, info) => {
  await login(page);
  await page.goto("/design-preview");
  await expect(page.getByRole("heading", { level: 1, name: "לוח עיצוב לאישור" })).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const small = await page.locator(".db-btn:not(.is-pressed)").evaluateAll((els) =>
    els
      .map((e) => e.getBoundingClientRect())
      .filter((r) => r.height < 43.5 || r.width < 43.5)
      .map((r) => `${r.width}x${r.height}`),
  );
  expect(small).toEqual([]);
  const dir = process.env.BOARD_SHOTS;
  if (dir) {
    await page.evaluate(() => {
      for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
        const pos = getComputedStyle(el).position;
        if ((pos === "fixed" || pos === "sticky") && !el.closest("main.db"))
          el.style.display = "none";
      }
    });
    const name = info.project.name === "iphone" ? "design-board-mobile" : "design-board-desktop";
    await page.locator("main.db").screenshot({ path: `${dir}/${name}.png` });
  }
});
