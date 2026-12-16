import { expect, test } from "@playwright/test";

/* Stage 8g: legal pages are public and say what the app really does. Privacy and terms are drafts. */
test("accessibility statement, privacy and terms", async ({ page }) => {
  await page.goto("/legal/accessibility");
  await expect(page.getByRole("heading", { name: "הצהרת נגישות", level: 1 })).toBeVisible();
  // 17ה: the statement is final (no draft note), names the standard, describes the menu
  await expect(page.getByRole("note")).toHaveCount(0);
  await expect(page.getByText(/ת״י 5568, המבוסס על הנחיות WCAG 2\.0 ברמה AA/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "תפריט הנגישות" })).toBeVisible();
  await expect(page.getByText(/רכז הנגישות: יוסף אור\. טלפון: 050-6322110/)).toBeVisible();
  await expect(page.getByRole("link", { name: "050-6322110" })).toHaveAttribute(
    "href",
    "tel:+972506322110",
  );
  await expect(
    page.getByRole("link", { name: "yosefoved19999@gmail.com" }).first(),
  ).toHaveAttribute("href", "mailto:yosefoved19999@gmail.com");
  await expect(page.getByText(/עודכן לאחרונה:/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "מגבלות ידועות" })).toBeVisible();

  await page.getByRole("link", { name: "מדיניות פרטיות" }).click();
  await expect(page.getByRole("heading", { name: "מדיניות פרטיות", level: 1 })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("טיוטה");
  for (const provider of ["Supabase", "Vercel", "Brevo", "Google"]) {
    await expect(page.getByText(new RegExp(`^${provider}:`))).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "הזכויות שלך" })).toBeVisible();

  await page.getByRole("link", { name: "תנאי שימוש" }).click();
  await expect(page.getByRole("heading", { name: "תנאי שימוש", level: 1 })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("טיוטה");
});

/* 17ז: an unknown address gets a Hebrew 404 in Tnufa's look, with a way back. */
test("404 in Hebrew", async ({ page }) => {
  const res = await page.goto("/legal/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "העמוד לא נמצא", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "חזרה להיום" })).toHaveAttribute("href", "/today");
});
