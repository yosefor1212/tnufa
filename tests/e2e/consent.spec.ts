import { expect, test } from "@playwright/test";
import { dismissWelcome } from "./helpers";

/*
 * Stage 10b: the marketing consent at signup (unchecked, exact wording, optional phone),
 * the per-channel settings and the unsubscribe link.
 */
const WORDING =
  "אני מסכים/ה לקבל מתנופה עדכונים ופרסומות במייל, בוואטסאפ וב-SMS, ומקבל/ת חודש מלא חינם. אפשר להסיר בכל רגע.";
/** A full signup creates a real account: only against the local stack (auto-confirm, no emails). */
const isLocal = (process.env.E2E_EMAIL ?? "").endsWith("@local.test");

test("signup: consent is unchecked, worded exactly, and kept on errors", async ({ page }) => {
  await page.goto("/signup");
  const consent = page.getByRole("checkbox", { name: WORDING });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.getByRole("textbox", { name: "שם תצוגה" }).fill("בודקת");
  await page.getByRole("textbox", { name: "אימייל" }).fill("someone@example.com");
  await page.getByLabel("סיסמה").fill("long-enough-1");
  const phone = page.getByRole("textbox", { name: "טלפון נייד (לא חובה)" });
  await phone.fill("12ab");
  await page.getByRole("button", { name: "יצירת חשבון" }).click();
  await expect(phone).toHaveAttribute("aria-invalid", "true");
  await expect(phone).toHaveAccessibleDescription(/מספר הטלפון לא תקין/);
  await expect(consent).toBeChecked();
  await expect(phone).toHaveValue("12ab");
});

test("unsubscribe link with a bad token says so, without logging in", async ({ page }) => {
  await page.goto("/unsubscribe?t=00000000-0000-4000-8000-000000000000&c=sms");
  await expect(page.getByRole("heading", { name: "הסרה מרשימת התפוצה" })).toBeVisible();
  await expect(page.getByText("להפסיק לקבל עדכונים ופרסומות מתנופה בSMS?")).toBeVisible();
  await page.getByRole("button", { name: "כן, להסיר" }).click();
  await expect(page.getByText(/הקישור לא תקין/)).toBeVisible();
});

test("signup with consent: channels on, free month, unsubscribe per channel", async ({
  page,
}, info) => {
  test.skip(!isLocal, "creates an account: local stack only");
  test.skip(info.project.name !== "desktop", "one new account is enough");
  await page.goto("/signup");
  await page.getByRole("textbox", { name: "שם תצוגה" }).fill("מסכימה");
  await page.getByRole("textbox", { name: "אימייל" }).fill(`consent-${Date.now()}@local.test`);
  await page.getByLabel("סיסמה").fill("local-pass-123");
  await page.getByRole("textbox", { name: "טלפון נייד (לא חובה)" }).fill("050-123-4567");
  await page.getByRole("checkbox", { name: WORDING }).check();
  await page.getByRole("button", { name: "יצירת חשבון" }).click();
  await expect(page).toHaveURL(/\/today/);
  await dismissWelcome(page);

  await page.goto("/settings?section=notifications");
  const section = page.locator("form", { has: page.getByRole("button", { name: "שמירת העדפות" }) });
  await expect(section.getByText(/חודש פרו חינם פעיל עד/)).toBeVisible();
  for (const name of ["במייל", "בוואטסאפ", "ב-SMS"]) {
    await expect(section.getByRole("checkbox", { name })).toBeChecked();
  }
  await expect(section.getByRole("textbox", { name: "טלפון נייד (לא חובה)" })).toHaveValue(
    "0501234567",
  );

  // WhatsApp needs a phone
  await section.getByRole("textbox", { name: "טלפון נייד (לא חובה)" }).fill("");
  await section.getByRole("button", { name: "שמירת העדפות" }).click();
  await expect(section.getByRole("textbox", { name: "טלפון נייד (לא חובה)" })).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await section.getByRole("checkbox", { name: "בוואטסאפ" }).uncheck();
  await section.getByRole("checkbox", { name: "ב-SMS" }).uncheck();
  await section.getByRole("button", { name: "שמירת העדפות" }).click();
  await expect(section.getByText("ההעדפות נשמרו.")).toBeVisible();
  await page.reload();
  await expect(section.getByRole("checkbox", { name: "בוואטסאפ" })).not.toBeChecked();
  await expect(section.getByRole("checkbox", { name: "במייל" })).toBeChecked();
  // Unsubscribing doesn't cancel the free month
  await expect(section.getByText(/חודש פרו חינם פעיל עד/)).toBeVisible();
});
