import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { hasAccount, login } from "./helpers";

/*
 * 17ז: "שיתוף תנופה". A ready message with my signup link (?ref=<short code>) that I can change,
 * then copy / WhatsApp / email (and the phone's own share sheet where there is one).
 */

test("the signup page keeps a valid ref and drops anything else", async ({ page }) => {
  await page.goto("/signup?ref=abcd1234");
  await expect(page.locator('input[name="ref"]')).toHaveValue("abcd1234");
  await page.goto("/signup?ref=<script>");
  await expect(page.locator('input[name="ref"]')).toHaveCount(0);
});

test("the share image is a PNG", async ({ request }) => {
  const res = await request.get("/opengraph-image");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("image/png");
  expect((await res.body()).length).toBeGreaterThan(10_000);
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("share from the settings: editable message, link with ref, WhatsApp and email", async ({
    page,
    context,
  }, info) => {
    await login(page);
    await page.goto("/settings?section=help");
    await page.getByRole("button", { name: "שיתוף תנופה" }).filter({ visible: true }).click();
    const dialog = page.getByRole("dialog", { name: "שיתוף תנופה" });
    const message = dialog.getByLabel("ההודעה");
    await expect(message).toHaveValue(/\/signup\?ref=[a-z0-9]{8}/);
    const link = (await message.inputValue()).match(/https?:\S+\/signup\?ref=[a-z0-9]{8}/)![0];

    await message.fill("נסו את תנופה");
    const whatsapp = dialog.getByRole("link", { name: /^שליחה בוואטסאפ/ });
    const wa = decodeURIComponent((await whatsapp.getAttribute("href"))!);
    expect(wa).toContain("https://wa.me/?text=נסו את תנופה");
    expect(wa).toContain(link); // the link is added back if I removed it
    const mail = decodeURIComponent(
      (await dialog.getByRole("link", { name: "שליחה במייל" }).getAttribute("href"))!,
    );
    expect(mail).toContain("נסו את תנופה");
    expect(mail).toContain(link);

    if (info.project.name === "desktop") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await dialog.getByRole("button", { name: "העתקת הקישור" }).click();
      await expect(dialog.getByRole("status")).toHaveText("הקישור הועתק");
    }

    const results = await new AxeBuilder({ page })
      .include("dialog[open]")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("iPhone: share from the 'עוד' sheet", async ({ page }, info) => {
    test.skip(info.project.name !== "iphone", "iPhone layout only");
    await login(page);
    const nav = page.getByRole("navigation", { name: "ניווט ראשי" }).filter({ visible: true });
    await nav.getByRole("button", { name: "עוד" }).click();
    await page
      .getByRole("dialog", { name: "עוד מסכים" })
      .getByRole("button", { name: "שיתוף תנופה" })
      .click();
    const dialog = page.getByRole("dialog", { name: "שיתוף תנופה" });
    await expect(dialog.getByLabel("ההודעה")).toHaveValue(/\/signup\?ref=/);
    const box = await dialog.boundingBox();
    expect(box!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  });
});
