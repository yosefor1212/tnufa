import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/* Stage 8e: welcome screens, guided tour, the help page. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("welcome screens lead into the tour; Esc closes", async ({ page }) => {
  await login(page);
  await page.goto("/help?welcome=1");
  const welcome = page.getByRole("dialog", { name: "ברוכים הבאים לתנופה" });
  await expect(welcome).toBeVisible();
  await expect(page.getByText("מסך 1 מתוך 4")).toBeAttached();
  // the address no longer asks for the welcome
  await expect(page).toHaveURL(/\/help$/);

  await page.getByRole("button", { name: "הבא" }).click();
  await expect(page.getByRole("dialog", { name: "בדיקת כדאיות ומטרה" })).toBeVisible();
  // keyboard: focus is on the main button
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "משימות להיום" })).toBeVisible();
  await page.getByRole("button", { name: "הקודם" }).click();
  await expect(page.getByRole("dialog", { name: "בדיקת כדאיות ומטרה" })).toBeVisible();
  await page.getByRole("button", { name: "הבא" }).click();
  await page.getByRole("button", { name: "הבא" }).click();
  await expect(page.getByRole("dialog", { name: "התמונה הגדולה" })).toBeVisible();
  await page.getByRole("button", { name: "להתחיל" }).click();

  // the guided tour
  const tour = page.getByRole("dialog", { name: "היום" });
  await expect(tour).toBeVisible();
  await expect(tour).toContainText("צעד 1 מתוך 7");
  await tour.getByRole("button", { name: "הבא" }).click();
  await expect(page.getByRole("dialog", { name: "יומן" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("tour")).toHaveCount(0);

  // Esc closes the welcome as well
  await page.goto("/help?welcome=1");
  await expect(welcome).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(welcome).toBeHidden();
});

test("the whole tour, from the help page", async ({ page }) => {
  await login(page);
  await page.goto("/help");
  await expect(page.getByRole("heading", { name: "איך משתמשים", level: 1 })).toBeVisible();
  // 17ז: every feature, each with a short line
  const features = page.getByRole("list", { name: "איך משתמשים" });
  for (const name of ["היום", "בדיקת כדאיות", "טיימר ריכוז", "הרגלים", "תפריט נגישות", "מנוי"]) {
    await expect(features.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await page.getByRole("link", { name: "הפעלת הסיור המודרך" }).click();
  await expect(page).toHaveURL(/\/today$/);
  for (const title of ["היום", "יומן", "הוספה מהירה", "רעיונות ועסקים", "דוחות", "סיכום שבועי"]) {
    const step = page.getByRole("dialog", { name: title });
    await expect(step).toBeVisible();
    await step.getByRole("button", { name: "הבא" }).click();
  }
  await page
    .getByRole("dialog", { name: "הגדרות ועזרה" })
    .getByRole("button", { name: "סיום" })
    .click();
  await expect(page.getByTestId("tour")).toHaveCount(0);
});

test("settings link to help, welcome and tour", async ({ page }) => {
  await login(page);
  await page.goto("/settings?section=help");
  await expect(page.getByRole("link", { name: 'לדף "איך משתמשים"' })).toBeVisible();
  await page.getByRole("link", { name: "הצגת מסך הפתיחה" }).click();
  await expect(page.getByRole("dialog", { name: "ברוכים הבאים לתנופה" })).toBeVisible();
  await page.getByRole("button", { name: "דילוג" }).click();
  await expect(page.getByRole("dialog", { name: "ברוכים הבאים לתנופה" })).toBeHidden();
});
