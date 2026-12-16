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
  "/settings",
  "/subscription",
];

async function walkTour(page: Page, where: string) {
  await page.getByRole("button", { name: "איך זה עובד?" }).filter({ visible: true }).click();
  const tour = page.getByTestId("tour");
  await expect(tour).toBeVisible();
  for (let step = 0; step < 6; step++) {
    // the card is focused on every step; the highlighted element is on the screen
    await expect(
      tour,
      `${where}: step ${step + 1} (${await tour.getAttribute("data-anchor")})`,
    ).toHaveAttribute("data-anchor-found", "true");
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
    await page.getByRole("button", { name: "איך זה עובד?" }).filter({ visible: true }).click();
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
