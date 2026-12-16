import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 17י (phone, 390px): Today's header buttons in one row, a small accessibility button that never
 * covers the end of the page, the quick-add field at full width with the microphone below it,
 * and the focus timer's chosen length marked clearly with one start button.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "phone layout only");
  await page.setViewportSize({ width: 390, height: 844 });
});

test("Today: 'איך זה עובד?', 'סדר לי את היום' and 'פעולות' share one row", async ({
  page,
}, info) => {
  const name = `שורה ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה להיום");
    await page.getByText("עוד אפשרויות").click();
    await page.getByRole("group", { name: "מתי לבצע" }).getByText("היום", { exact: true }).click();
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("list", { name: "משימות" }).getByText("משימה להיום")).toBeVisible();

    await page.goto("/today");
    const row = page.locator('[data-tour="today-actions"]');
    const tour = row.getByRole("button", { name: "איך זה עובד?" });
    const plan = row.getByRole("link", { name: "סדר לי את היום" });
    const more = row.locator("summary");
    await expect(plan).toBeVisible();
    const [a, b, c] = await Promise.all([tour, plan, more].map((l) => l.boundingBox()));
    expect(Math.abs(a!.y - b!.y), "tour and plan on one row").toBeLessThan(6);
    expect(Math.abs(a!.y - c!.y), "menu on the same row").toBeLessThan(6);
    // the page's menu is no longer called "עוד" (the bottom bar's "עוד" opens other screens)
    await expect(more).toContainText("פעולות");
    await expect(more).not.toHaveText(/^עוד$/);
    await more.click();
    await expect(row.getByRole("button", { name: "הדפסה / PDF" })).toBeVisible();
  } finally {
    await page.goto("/items");
    await page.getByRole("link", { name }).first().click();
    await deleteOpenItem(page);
  }
});

test("the accessibility button is 44px and never covers the end of the page", async ({ page }) => {
  await login(page);
  for (const path of ["/today", "/focus", "/habits"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const fab = page.getByRole("button", { name: "תפריט נגישות" });
    const f = (await fab.boundingBox())!;
    expect(f.width, `${path}: width`).toBeLessThanOrEqual(45);
    expect(f.height, `${path}: height`).toBeLessThanOrEqual(45);
    // above the bottom bar
    const bar = (await page.locator("[data-bottom-nav]").filter({ visible: true }).boundingBox())!;
    expect(f.y + f.height, `${path}: above the bar`).toBeLessThanOrEqual(bar.y);
    // scrolled to the end: the last thing on the page ends above the button
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(300);
    const fab2 = (await fab.boundingBox())!;
    const lastBottom = await page.evaluate(() => {
      const kids = [...document.querySelectorAll("main *")].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
      });
      return Math.max(...kids.map((el) => el.getBoundingClientRect().bottom));
    });
    expect(lastBottom, `${path}: the end of the page is not under the button`).toBeLessThanOrEqual(
      fab2.y + 1,
    );
  }
});

test("quick add: full-width field, the microphone below it, the tab is 'משימה'", async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = "";
      interimResults = false;
      continuous = false;
      onresult = null;
      onerror = null;
      onend = null;
      start() {}
      stop() {}
      abort() {}
    }
    const w = window as unknown as Record<string, unknown>;
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
  });
  await login(page);
  await page.goto("/today");
  const sheet = page.getByRole("dialog", { name: "הוספה מהירה" });
  await expect(async () => {
    if (!(await sheet.isVisible())) await page.getByRole("button", { name: "הוספה מהירה" }).click();
    await expect(sheet).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  await expect(sheet.getByRole("tab", { name: "משימה", exact: true })).toBeVisible();
  await expect(sheet.getByRole("tab", { name: "משימה לפריט קיים" })).toHaveCount(0);

  for (const tab of ["רעיון חדש", "משימה"]) {
    await sheet.getByRole("tab", { name: tab, exact: true }).click();
    const field = sheet.getByRole("textbox", { name: tab === "משימה" ? "משימה" : "מה הרעיון?" });
    const mic = sheet.getByRole("button", { name: "הקלטה קולית" });
    await expect(mic).toBeVisible();
    const s = (await sheet.boundingBox())!;
    const f = (await field.boundingBox())!;
    const m = (await mic.boundingBox())!;
    expect(f.width, `${tab}: the field is full width`).toBeGreaterThan(s.width - 48);
    expect(m.y, `${tab}: the microphone is below the field`).toBeGreaterThanOrEqual(f.y + f.height);
    expect(m.height).toBeGreaterThanOrEqual(43);
    // a long text is not cut off at the edge
    await field.fill("לשלוח הצעת מחיר ללקוח החדש עד סוף השבוע");
    await expect(field).toHaveValue("לשלוח הצעת מחיר ללקוח החדש עד סוף השבוע");
  }
});

test("focus timer: the chosen length is clear, one big start button follows it", async ({
  page,
}) => {
  await page.clock.install();
  await login(page);
  await page.goto("/focus");
  const lengths = page.getByRole("group", { name: "כמה זמן?" });
  const start = page.getByRole("button", { name: /^התחלה · / });
  await expect(start).toHaveText("התחלה · 25 דקות");

  const chosen = lengths.getByRole("button", { name: /^45 דקות/ });
  await chosen.click();
  await expect(chosen).toHaveAttribute("aria-pressed", "true");
  await expect(chosen).toContainText("✓");
  await expect(chosen).toHaveCSS("background-color", "rgb(238, 238, 235)"); // gray wash + green border
  await expect(start).toHaveText("התחלה · 45 דקות");
  await expect(lengths.getByRole("button", { name: /^25 דקות/ })).toHaveAttribute(
    "aria-pressed",
    "false",
  );

  // "זמן אחר" only picks a length
  const other = page.getByRole("spinbutton", { name: /זמן אחר/ });
  await other.fill("40");
  await expect(start).toHaveText("התחלה · 40 דקות");
  await expect(chosen).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("timer")).toHaveCount(0);

  // the start button is one big button below everything
  const s = (await start.boundingBox())!;
  const o = (await other.boundingBox())!;
  expect(s.y).toBeGreaterThan(o.y + o.height);
  expect(s.width).toBeGreaterThan(300);
  await start.click();
  await expect(page.getByRole("timer")).toHaveText(/^(39|40):\d\d$/);
  await page.getByRole("button", { name: "ביטול בלי שמירה" }).click();
});
