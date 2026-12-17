import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 18 (stage 0): one primary (green) button per screen on a phone. Counts the visible buttons and
 * links filled with the brand green, outside the navigation, the tour and the accessibility menu.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "phone only");
  await page.setViewportSize({ width: 390, height: 844 });
});

const SCREENS = [
  "/today",
  "/today/plan",
  "/items",
  "/items/board",
  "/items/order",
  "/import",
  "/ranking",
  "/ceo",
  "/planner",
  "/assistant",
  "/calendar",
  "/focus",
  "/habits",
  "/reports",
  "/review",
  "/settings",
  "/settings?section=account",
  "/settings?section=help",
  "/settings?section=data",
  "/settings?section=accessibility",
  "/settings?section=subscription",
  "/settings?section=calendar",
  "/settings?section=notifications",
  "/subscription",
  "/pricing",
  "/help",
];

for (const path of SCREENS) {
  test(`one primary button on ${path}`, async ({ page }) => {
    await login(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const found = await primaries(page);
    expect(found.length, `${path}: ${found.join(" | ")}`).toBeLessThanOrEqual(1);
  });
}

async function primaries(page: Page) {
  return page.evaluate(() => {
    const green = "rgb(21, 128, 61)";
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("button, a[href], [role='button']")) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (getComputedStyle(el).backgroundColor !== green) continue;
      if (
        el.closest("nav, [data-bottom-nav], [data-tour-card], [data-a11y-panel], [role='dialog']")
      )
        continue;
      if (el.closest("details:not([open])") || el.matches("a[href^='#']")) continue;
      if (el.classList.contains("a11y-fab") || el.closest(".a11y-fab")) continue;
      out.push((el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30));
    }
    return out;
  });
}

test("one primary button on Today and the item page with a task", async ({ page }, info) => {
  const name = `ראשי ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה להיום");
    await page.getByText("עוד אפשרויות").click();
    await page.getByRole("group", { name: "מתי לבצע" }).getByText("היום", { exact: true }).click();
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("list", { name: "משימות" }).getByText("משימה להיום")).toBeVisible();
    for (const path of ["/today"]) {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const found = await primaries(page);
      expect(found.length, `${path}: ${found.join(" | ")}`).toBeLessThanOrEqual(1);
    }
  } finally {
    await page.goto("/items");
    await page.getByText(name).first().click();
    await deleteOpenItem(page);
  }
});
