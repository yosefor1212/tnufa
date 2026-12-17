import { expect, test, type Page } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * Stage 0 (phone, 390px): on every screen each visible button / link / field is at least 44px,
 * nothing else covers its middle, and a button without a click handler is not left in the page.
 * Links inside running text are exempt (WCAG 2.5.8 inline exception).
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
  "/help",
  "/subscription",
  "/pricing",
];

async function audit(page: Page) {
  return page.evaluate(() => {
    const out: string[] = [];
    const sel =
      'button, [role="button"], [role="tab"], summary, a[href], input:not([type="hidden"]), select, textarea';
    const label = (el: Element) =>
      `${el.tagName.toLowerCase()}[${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}]`;
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      if (
        el.matches("a.sr-only, a[href^='#']") &&
        el.closest("body") &&
        el.getBoundingClientRect().width < 40
      )
        continue;
      const style = getComputedStyle(el);
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || style.visibility === "hidden") continue;
      if (el.closest("[inert], [hidden], [aria-hidden='true']")) continue;
      if (el.closest("[data-tour-card]")) continue;
      const closed = el.closest("details:not([open])");
      if (closed && !(el.tagName === "SUMMARY" && el.parentElement === closed)) continue;
      // A skip link or an element outside the viewport width is not tappable.
      if (r.right < 0 || r.left > innerWidth) continue;
      const inText =
        el.tagName === "A" &&
        !!el.closest("p, li, dd") &&
        getComputedStyle(el).display === "inline";
      const isCheckbox = el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type);
      if (!inText) {
        // Checkboxes / radios are measured through their label.
        const box = isCheckbox ? (el.closest("label")?.getBoundingClientRect() ?? r) : r;
        if (box.height < 43.5 || (box.width < 43.5 && el.tagName !== "A")) {
          out.push(`small ${label(el)} ${Math.round(box.width)}x${Math.round(box.height)}`);
        }
      }
      // Covered: the point in the middle (inside the viewport) belongs to something else.
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      if (cy >= 0 && cy <= innerHeight && cx >= 0 && cx <= innerWidth) {
        const top = document.elementFromPoint(cx, cy);
        if (
          top &&
          top !== el &&
          !el.contains(top) &&
          !top.contains(el) &&
          !el.closest("label")?.contains(top)
        ) {
          out.push(`covered ${label(el)} by ${label(top)}`);
        }
      }
      // No handler at all: a button that is not a submit / reset, not in a form and not a toggle.
      if (el.tagName === "BUTTON" && !(el as HTMLButtonElement).disabled) {
        const b = el as HTMLButtonElement;
        const hasForm = !!b.form || b.type === "submit";
        const toggles = b.hasAttribute("aria-expanded") || b.hasAttribute("aria-pressed");
        const hasReact = Object.keys(b).some((k) => k.startsWith("__reactProps"));
        const props = hasReact
          ? (b as unknown as Record<string, { onClick?: unknown }>)[
              Object.keys(b).find((k) => k.startsWith("__reactProps"))!
            ]
          : undefined;
        if (!hasForm && !toggles && !props?.onClick && !b.hasAttribute("data-no-click-ok")) {
          out.push(`no-handler ${label(el)}`);
        }
      }
    }
    return [...new Set(out)];
  });
}

for (const path of SCREENS) {
  test(`tap targets on ${path}`, async ({ page }) => {
    await login(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const problems = await audit(page);
    expect(problems, path).toEqual([]);
  });
}

test("a pressed button gives visual feedback (global :active rule)", async ({ page }) => {
  await login(page);
  await page.goto("/today");
  const btn = page.getByRole("button", { name: "הוספה מהירה" }).first();
  await expect(btn).toBeVisible();
  const before = await btn.evaluate((e) => getComputedStyle(e).transform);
  const box = await btn.boundingBox();
  if (!box) throw new Error("no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  const during = await btn.evaluate((e) => getComputedStyle(e).transform);
  await page.mouse.up({ button: "left" });
  expect(during).not.toBe(before);
});
