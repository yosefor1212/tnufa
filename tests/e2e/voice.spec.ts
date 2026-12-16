import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 15א: voice input in quick add. Browsers here have no speech service, so a fake
 * SpeechRecognition "hears" a sentence; it goes through the 12א free-text reading like typing.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

const HEARD = "להתקשר לספק מחר בשעה 17:00 דחוף";

test("voice: the words fill the field and are read like typed text", async ({ page }, info) => {
  await page.addInitScript((heard) => {
    class FakeRecognition {
      lang = "";
      interimResults = false;
      continuous = false;
      onresult: ((e: unknown) => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onend: (() => void) | null = null;
      start() {
        (window as unknown as { __lang: string }).__lang = this.lang;
        setTimeout(() => this.onresult?.({ results: [[{ transcript: heard }]] }), 50);
        setTimeout(() => this.onend?.(), 100);
      }
      stop() {
        this.onend?.();
      }
      abort() {}
    }
    const w = window as unknown as Record<string, unknown>;
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
  }, HEARD);

  const name = `קול ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.goto("/today");
    await page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true }).click();
    const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
    await dialog.getByRole("tab", { name: "משימה", exact: true }).click();
    const mic = dialog.getByRole("button", { name: "הקלטה קולית" });
    await expect(mic).toHaveAttribute("aria-pressed", "false");
    await mic.click();
    await expect(dialog.getByRole("textbox", { name: "משימה" })).toHaveValue(HEARD);
    await expect(dialog.getByRole("status").filter({ hasText: "ההקלטה הסתיימה" })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __lang: string }).__lang)).toBe(
      "he-IL",
    );
    // the 12א reading: tomorrow, 17:00, urgent
    const hint = dialog.locator("#quick-title-hint");
    await expect(hint).toContainText("מחר");
    await expect(hint).toContainText("17:00");
    await expect(hint).toContainText("דחוף");
  } finally {
    await page.keyboard.press("Escape");
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("voice: no button where the browser can't listen", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as Record<string, unknown>;
    delete w.SpeechRecognition;
    delete w.webkitSpeechRecognition;
  });
  await login(page);
  await page.goto("/today");
  const dialog = page.getByRole("dialog", { name: "הוספה מהירה" });
  await expect(async () => {
    if (!(await dialog.isVisible())) {
      await page.getByRole("button", { name: "הוספה מהירה" }).filter({ visible: true }).click();
    }
    await dialog.getByRole("tab", { name: "רעיון חדש" }).click({ timeout: 3000 });
  }).toPass({ timeout: 15_000 });
  await expect(dialog.getByRole("textbox", { name: "מה הרעיון?" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "הקלטה קולית" })).toHaveCount(0);
});
