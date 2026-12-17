import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab, openFold } from "./helpers";

/*
 * Stage 8g: automatic accessibility check (axe) of every screen, against WCAG 2.1 AA
 * (the level Israeli standard 5568 requires). Runs on desktop and iPhone.
 */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectAccessible(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map(
    (v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
  );
  expect.soft(summary, `${label}: ${summary.join("\n")}`).toEqual([]);
}

/** Elements that stick out of the screen sideways (visually hidden ones excluded). */
async function overflowing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const width = document.documentElement.clientWidth;
    for (const el of document.body.querySelectorAll<HTMLElement>("*")) {
      if (el.closest(".sr-only, dialog:not([open]), [hidden]")) continue;
      // the content of a closed <details> is not shown, whatever rectangle the browser reports
      const closed = el.closest("details:not([open])");
      if (closed && !el.closest("summary")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (r.right > width + 1 || r.left < -1) {
        out.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 120));
      }
    }
    return out.slice(0, 5);
  });
}

const PUBLIC = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/legal/privacy",
  "/legal/terms",
  "/legal/accessibility",
  "/legal/no-such-page",
  "/pricing",
  "/unsubscribe?t=00000000-0000-4000-8000-000000000000&c=email",
];

test("public pages", async ({ page }) => {
  for (const path of PUBLIC) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "הצהרת נגישות" })).toBeVisible();
    await expectAccessible(page, path);
  }
});

/*
 * Text resize (WCAG 1.4.4): 200% text on a computer screen. Reflow (1.4.10): a 320px-wide
 * screen (what 400% zoom leaves on a computer). Both without sideways scrolling or cut-off text.
 */
async function checkResizeAndReflow(page: Page, paths: string[], label = "") {
  for (const path of paths) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
    expect.soft(await overflowing(page), `200% ${label || path}`).toEqual([]);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    expect.soft(await overflowing(page), `320px ${label || path}`).toEqual([]);
  }
}

test("public pages: 200% text and a 320px screen", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "sizes are set by the test itself");
  await checkResizeAndReflow(page, PUBLIC);
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("keyboard: skip link, visible focus; reduced motion; footer links", async ({
    page,
  }, info) => {
    test.skip(info.project.name !== "desktop", "keyboard on a computer");
    await login(page);
    await page.goto("/today");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "דילוג לתוכן הראשי" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
    // the next Tab stays inside the content, with a visible outline
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      return { inMain: !!el.closest("main"), style: getComputedStyle(el).outlineStyle };
    });
    expect(outline.inMain).toBe(true);
    expect(outline.style).not.toBe("none");

    const footer = page.getByRole("navigation", { name: "מידע על האתר" });
    await expect(footer.getByRole("link", { name: "הצהרת נגישות" })).toBeVisible();
    await expect(footer.getByRole("link", { name: "מדיניות פרטיות" })).toBeVisible();

    await page.emulateMedia({ reducedMotion: "reduce" });
    const duration = await page
      .getByRole("link", { name: "רעיונות ועסקים" })
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(parseFloat(duration)).toBeLessThan(0.001);
  });

  test("every screen, and the open dialogs", async ({ page }, info) => {
    test.setTimeout(120_000); // every screen, at three sizes: longer than the default
    await login(page);
    await createIdea(page, `נגישות ${info.project.name} ${Date.now()}`);
    const itemUrl = page.url();
    try {
      await expectAccessible(page, "item page");
      // 17ב: every tab of the item page, and the task edit dialog
      await page.getByRole("textbox", { name: "הוספת משימה" }).fill("משימה לבדיקת נגישות");
      await page.getByRole("button", { name: "הוספה", exact: true }).click();
      await page.getByRole("button", { name: 'עריכה: "משימה לבדיקת נגישות"' }).click();
      await expect(page.getByRole("dialog", { name: "עריכת משימה" })).toBeVisible();
      await expectAccessible(page, "task edit dialog");
      const editDialog = page.getByRole("dialog", { name: "עריכת משימה" });
      await editDialog.getByRole("button", { name: "ביטול" }).click();
      await expect(editDialog).toBeHidden();
      for (const tab of ["פרטים ומטרה", "שיתוף", "היסטוריה"]) {
        await openTab(page, tab);
        await expectAccessible(page, `item page, ${tab}`);
      }
      // stages 2-4: every folded part of the details tab open, with its add form, and a restricted project
      await openTab(page, "פרטים ומטרה");
      for (const title of ["מטרות נוספות", "אבני דרך", "מסמכים", "כספים"]) {
        await openFold(page, title);
      }
      for (const add of ["הוסף מטרה", "הוספת מסמך", "הוספת הכנסה או הוצאה"]) {
        await page.getByRole("button", { name: add }).click();
      }
      await expectAccessible(page, "item details, every part open");
      await openTab(page, "משימות");
      await page.getByRole("button", { name: /^פרויקטים · / }).click();
      await page.getByRole("textbox", { name: "פרויקט חדש" }).fill("כספים");
      await page.getByRole("button", { name: "הוספת פרויקט" }).click();
      await page.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" }).check();
      await expectAccessible(page, "item projects with the access editor");
      await page.goto("/habits");
      await page.getByRole("button", { name: "הרגל חדש" }).first().click();
      await expect(page.getByRole("dialog", { name: "הרגל חדש" })).toBeVisible();
      await expectAccessible(page, "new habit dialog");
      await page.keyboard.press("Escape");
      for (const path of [
        "/today",
        "/today/plan",
        "/calendar",
        "/calendar?view=week",
        "/items",
        "/items?view=archive",
        "/items/board",
        "/focus",
        "/habits",
        "/share?text=%D7%A8%D7%A2%D7%99%D7%95%D7%9F",
        "/ranking",
        "/ceo",
        "/planner",
        "/assistant",
        "/items/order",
        "/import",
        "/review",
        "/reports",
        "/help",
        "/settings",
        "/settings?section=account",
        "/settings?section=notifications",
        "/settings?section=calendar",
        "/settings?section=accessibility",
        "/settings?section=data",
        "/settings?section=help",
        "/subscription",
      ]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        await expectAccessible(page, path);
      }
      if (info.project.name === "desktop") {
        await checkResizeAndReflow(page, [
          "/today",
          "/today/plan",
          "/calendar",
          "/items",
          "/items/board",
          "/focus",
          "/ranking",
          "/ceo",
          "/planner",
          "/assistant",
          "/items/order",
          "/import",
          "/review",
          "/reports",
          "/help",
          "/settings",
          itemUrl,
        ]);
        await page.setViewportSize({ width: 1280, height: 800 });
      }

      await page.goto("/help?welcome=1");
      await expect(page.getByRole("dialog", { name: "ברוכים הבאים לתנופה" })).toBeVisible();
      await expectAccessible(page, "welcome dialog");
      await page.getByRole("button", { name: "דילוג" }).click();

      await page.goto("/today?tour=1");
      await expect(page.getByRole("dialog", { name: "היום" })).toBeVisible();
      await expect(page).toHaveURL(/\/today$/);
      await expect(page).toHaveTitle(/היום/);
      await expectAccessible(page, "tour");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "הוספה מהירה" }).first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectAccessible(page, "quick add");
      // The task tab with the free-text preview (12א).
      const quick = page.getByRole("dialog");
      await quick.getByRole("tab", { name: "משימה", exact: true }).click();
      await quick.getByRole("textbox", { name: "משימה" }).fill("מחר ב-17:00 לשלוח הצעה דחוף");
      await expect(quick.getByText("זיהיתי:")).toBeVisible();
      // the save button fades in once the items have loaded
      await expect(quick.getByRole("button", { name: "שמירה" })).toBeEnabled();
      await page.waitForTimeout(300);
      await expectAccessible(page, "quick add, task with preview");
      await page.keyboard.press("Escape");
    } finally {
      await page.goto(itemUrl);
      await deleteOpenItem(page);
    }
  });
});
