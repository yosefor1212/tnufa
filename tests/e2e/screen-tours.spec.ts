import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 17ז: every screen has "איך זה עובד?" with a short tour. Each step must find its element on the
 * screen (data-tour): a screen that changes updates its tour (CLAUDE.md), and this test says so.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

const SCREENS = [
  "/today",
  "/items",
  "/calendar",
  "/focus",
  "/habits",
  "/reports",
  "/review",
  "/ranking",
  "/items/order",
  "/import",
  "/settings",
  "/subscription",
];

/** 17ט: the card sits right next to the highlighted element (an arrow between them), on screen. */
async function expectCardBesideElement(page: Page, where: string) {
  const card = page.getByTestId("tour").getByRole("dialog");
  await expect(async () => {
    const side = await card.getAttribute("data-side");
    const c = (await card.boundingBox())!;
    const view = page.viewportSize()!;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.x + c.width).toBeLessThanOrEqual(view.width + 1);
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(c.y + c.height).toBeLessThanOrEqual(view.height + 1);
    if (side === "none") return; // too tall to sit beside: at the bottom of the screen
    await expect(card.getByTestId("tour-arrow")).toBeVisible();
    const e = (await page.getByTestId("tour-highlight").boundingBox())!;
    // the highlight is 6px + a 4px ring around the element; the card is 20px from the element
    const gap =
      side === "below"
        ? c.y - (e.y + e.height)
        : side === "above"
          ? e.y - (c.y + c.height)
          : side === "left"
            ? e.x - (c.x + c.width)
            : c.x - (e.x + e.width);
    const info = `${where}: card ${side} the element, gap ${gap} (card ${JSON.stringify(c)}, element ${JSON.stringify(e)})`;
    expect(gap, info).toBeGreaterThanOrEqual(0);
    expect(gap, info).toBeLessThanOrEqual(20);
  })
    .toPass({ timeout: 3000 })
    .catch(async (err: Error) => {
      throw new Error(
        `${err.message}\n${await card.getAttribute("data-side")} card=${JSON.stringify(await card.boundingBox())} el=${JSON.stringify(
          await page
            .getByTestId("tour-highlight")
            .boundingBox()
            .catch(() => null),
        )} anchor=${await page.getByTestId("tour").getAttribute("data-anchor")}`,
      );
    });
}

/** The tour entry: the small "?" next to the title (compact), or inside the title's explanation popover. */
async function startTour(page: Page) {
  const button = page.getByRole("button", { name: "איך זה עובד?" }).filter({ visible: true });
  if (!(await button.count())) {
    await page
      .locator('[data-tour="page-header"]')
      .getByRole("button", { name: /^מה זה/ })
      .first()
      .click();
  }
  await button.first().click();
}

async function walkTour(page: Page, where: string) {
  await startTour(page);
  const tour = page.getByTestId("tour");
  await expect(tour).toBeVisible();
  for (let step = 0; step < 6; step++) {
    // the card is focused on every step; the highlighted element is on the screen
    await expect(
      tour,
      `${where}: step ${step + 1} (${await tour.getAttribute("data-anchor")})`,
    ).toHaveAttribute("data-anchor-found", "true");
    await expectCardBesideElement(page, where);
    const done = tour.getByRole("button", { name: "סיום", exact: true });
    if (await done.isVisible()) {
      await done.click();
      break;
    }
    await tour.getByRole("button", { name: "הבא", exact: true }).click();
  }
  await expect(tour).toHaveCount(0);
}

test("every screen's tour finds each of its steps", async ({ page }, info) => {
  test.setTimeout(120_000);
  await login(page);
  for (const path of SCREENS) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await walkTour(page, path);
  }
  // the item page
  await createIdea(page, `סיור ${info.project.name} ${Date.now()}`);
  try {
    await walkTour(page, "item");
    // Esc ends a tour
    await startTour(page);
    await expect(page.getByTestId("tour")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("tour")).toHaveCount(0);
  } finally {
    await deleteOpenItem(page);
  }
});

test("the first visit to a screen offers its tour, once", async ({ page }) => {
  await login(page);
  await page.evaluate(() => {
    sessionStorage.setItem("tours-reset", "1");
    localStorage.removeItem("tnufa-screen-tours");
  });
  await page.goto("/habits");
  const offer = page.getByRole("region", { name: "הצעה לסיור קצר" });
  await expect(offer).toBeVisible();
  await expect(offer).toContainText("פעם ראשונה בהרגלים?");
  // 17ט: the offer and the accessibility button never cover each other: both can be clicked
  const fab = page.getByRole("button", { name: "תפריט נגישות" });
  await fab.click({ trial: true });
  await offer.getByRole("button", { name: "לסיור הקצר" }).click({ trial: true });
  await offer.getByRole("button", { name: "לא עכשיו" }).click({ trial: true });
  const a = (await offer.boundingBox())!;
  const b = (await fab.boundingBox())!;
  const apart =
    a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;
  expect(apart, "the offer overlaps the accessibility button").toBe(true);
  // on a phone, above the bottom bar
  const bar = page.locator("[data-bottom-nav]").filter({ visible: true });
  if (await bar.count()) {
    const nav = (await bar.boundingBox())!;
    expect(a.y + a.height).toBeLessThanOrEqual(nav.y);
  }
  await fab.click();
  await expect(page.getByRole("dialog", { name: "תפריט נגישות" })).toBeVisible();
  await expect(offer).toBeVisible();
  await page.getByRole("button", { name: "סגירה של תפריט הנגישות" }).click();
  await expect(page.getByRole("dialog", { name: "תפריט נגישות" })).toHaveCount(0);
  await offer.getByRole("button", { name: "לא עכשיו" }).click();
  await expect(offer).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("heading", { name: "הרגלים", level: 1 })).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(offer).toHaveCount(0);

  await page.goto("/focus");
  await offer.getByRole("button", { name: "לסיור הקצר" }).click();
  const tour = page.getByTestId("tour");
  await expect(tour.getByRole("dialog")).toContainText("טיימר ריכוז · צעד 1 מתוך 3");
  await page.keyboard.press("Escape");
  await expect(tour).toHaveCount(0);
});
