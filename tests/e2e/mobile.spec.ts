import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * 17ו "mobile first": every screen at 360, 375 and 390 wide (and one landscape): no sideways
 * scrolling, no cut-off buttons, every touch target at least 44px, no icon-only button,
 * fields at least 16px (no iPhone zoom), and nothing hidden behind the bottom bar.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

const SIZES = [
  { width: 360, height: 740 },
  { width: 375, height: 812 },
  { width: 390, height: 844 },
];
const LANDSCAPE = { width: 844, height: 390 };

const SCREENS = [
  "/today",
  "/today/plan",
  "/calendar",
  "/items",
  "/items/board",
  "/focus",
  "/habits",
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
];

type Problem = string;

/** Everything wrong with the screen as it is now (at most a few of each kind). */
async function problems(page: Page): Promise<Problem[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const name = (el: Element) =>
      `${el.tagName.toLowerCase()}[${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}]`;
    const visible = (el: Element) => {
      if (
        el.closest(
          ".sr-only, [hidden], [aria-hidden='true'], dialog:not([open]), details:not([open]) > :not(summary)",
        )
      )
        return false;
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    const doc = document.documentElement;
    if (doc.scrollWidth > doc.clientWidth + 1) out.push(`sideways scroll: ${doc.scrollWidth}px`);

    const controls = [
      ...document.querySelectorAll<HTMLElement>(
        "a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab]",
      ),
    ].filter(visible);
    for (const el of controls) {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      // links inside running text are exempt (WCAG 2.5.8); checkboxes count with their label
      const inline = s.display === "inline" || el.closest("label") !== null;
      if (!inline && (r.width < 43.5 || r.height < 43.5)) {
        out.push(`small target ${Math.round(r.width)}×${Math.round(r.height)}: ${name(el)}`);
      }
      const role = el.getAttribute("role") ?? "";
      const isField = el.matches("input, select, textarea");
      if (!isField && !["checkbox", "switch", "radio"].includes(role) && !el.dataset.iconOk) {
        if (!(el.innerText ?? "").trim()) out.push(`icon only: ${name(el)}`);
      }
      if (isField && parseFloat(s.fontSize) < 16) out.push(`field under 16px: ${name(el)}`);
      if (!isField && el.scrollWidth > el.clientWidth + 2 && s.overflow !== "visible") {
        if (!el.querySelector(".truncate")) out.push(`cut off: ${name(el)}`);
      }
    }
    return [...new Set(out)].slice(0, 15);
  });
}

/** Scrolled to the very bottom, the end of the content is above the bottom bar. */
async function clearOfBottomBar(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    const nav = document.querySelector("[data-bottom-nav]");
    const last = document.querySelector("main")?.lastElementChild;
    if (!nav || !last) return null;
    const navTop = nav.getBoundingClientRect().top;
    const bottom = last.getBoundingClientRect().bottom;
    return bottom > navTop + 1
      ? `content ends ${Math.round(bottom - navTop)}px under the bar`
      : null;
  });
}

/** A finger moving sideways across `el` (pointer events of type touch). */
async function swipe(page: Page, selector: string, dx: number) {
  await page.locator(selector).evaluate(async (el, dx) => {
    const r = el.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const x0 = r.left + r.width / 2;
    const fire = (type: string, x: number) =>
      el.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerType: "touch",
          pointerId: 7,
          isPrimary: true,
          clientX: x,
          clientY: y,
        }),
      );
    fire("pointerdown", x0);
    for (let i = 1; i <= 6; i++) {
      fire("pointermove", x0 + (dx * i) / 6);
      await new Promise((ok) => setTimeout(ok, 16));
    }
    fire("pointerup", x0 + dx);
  }, dx);
}

test("today on a phone: swipe to done and undo, long press for every action", async ({
  page,
}, info) => {
  test.skip(info.project.name !== "iphone", "touch");
  const stamp = Date.now();
  const title = `להחליק ${stamp}`;
  await login(page);
  await createIdea(page, `החלקה ${stamp}`);
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await page.getByRole("button", { name: `הצעד הבא: לקבוע את "${title}"` }).click();
  await page.getByRole("button", { name: "הוסף להיום" }).click();
  await expect(page.getByText("נמצאת ברשימת היום")).toBeVisible();
  const itemUrl = page.url();
  try {
    await page.goto("/today");
    const open = page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` });
    await expect(open).toBeVisible();
    // every action on the row has a word, and the screen passes the phone checks
    const row = page.getByRole("listitem").filter({ has: open }).last();
    await expect(row.getByRole("link", { name: `ריכוז: טיימר ל"${title}"` })).toContainText(
      "ריכוז",
    );
    await expect(row.getByRole("button", { name: `מחר: לדחות את "${title}" למחר` })).toContainText(
      "מחר",
    );
    expect.soft(await problems(page), "today with a task").toEqual([]);

    // swipe right: done, with "בטל" in a toast
    await row.evaluate((el) => el.setAttribute("data-swipe-test", "1"));
    await swipe(page, '[data-swipe-test="1"] > div', 130);
    await expect(page.getByRole("checkbox", { name: `ביטול ההשלמה של "${title}"` })).toBeVisible();
    const toast = page.getByRole("status").filter({ hasText: "סומנה כבוצעה" });
    await toast.getByRole("button", { name: "בטל" }).click();
    await expect(open).toBeVisible();

    // long press: the actions sheet, every action in words
    await row.evaluate((el) => el.setAttribute("data-swipe-test", "1"));
    await page.locator('[data-swipe-test="1"] > div').evaluate(async (el) => {
      const r = el.getBoundingClientRect();
      const init = {
        bubbles: true,
        pointerType: "touch",
        pointerId: 8,
        isPrimary: true,
        clientX: r.left + 30,
        clientY: r.top + r.height / 2,
      };
      el.dispatchEvent(new PointerEvent("pointerdown", init));
      await new Promise((ok) => setTimeout(ok, 700));
      el.dispatchEvent(new PointerEvent("pointerup", init));
    });
    const sheet = page.getByRole("dialog", { name: "פעולות למשימה" });
    await expect(sheet).toBeVisible();
    for (const name of ["עריכה", "דחייה למחר", "טיימר ריכוז", "העברה לפריט", "מחיקה"]) {
      await expect(
        sheet.getByRole(name === "טיימר ריכוז" ? "link" : "button", { name }),
      ).toBeVisible();
    }
    await sheet.getByRole("button", { name: "סגירה" }).click();
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("quick add on a phone: a bottom sheet with one-tap chips", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "phone");
  await login(page);
  await page.goto("/today");
  const sheet = page.getByRole("dialog", { name: "הוספה מהירה" });
  // a tap before the page is ready does nothing: tap again
  await expect(async () => {
    await page.getByRole("button", { name: "הוספה מהירה" }).click();
    await expect(sheet).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
  // at the bottom of the screen, with a close button in words, the text field focused
  const box = await sheet.boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBeGreaterThanOrEqual(height - 2);
  await expect(sheet.getByRole("button", { name: "סגירה" })).toContainText("סגירה");
  await sheet.getByRole("tab", { name: "משימה", exact: true }).click();
  const field = sheet.getByRole("textbox", { name: "משימה" });
  await field.fill("להתקשר לרואה החשבון");
  await sheet.getByRole("button", { name: "מחר" }).click();
  await sheet.getByRole("button", { name: "דחוף" }).click();
  await expect(field).toHaveValue("להתקשר לרואה החשבון מחר דחוף");
  await expect(sheet.getByText("זיהיתי:")).toBeVisible();
  await sheet.getByRole("button", { name: "שעה…" }).click();
  await sheet.getByRole("textbox", { name: "שעה", exact: true }).fill("17:30");
  await expect(field).toHaveValue("להתקשר לרואה החשבון מחר דחוף ב-17:30");
  expect.soft(await problems(page), "quick add sheet").toEqual([]);
  await sheet.getByRole("button", { name: "סגירה" }).click();
  await expect(sheet).toBeHidden();
});

test("accessibility menu on a phone: a bottom sheet of tiles", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "phone");
  await page.goto("/login");
  await page.getByRole("button", { name: "תפריט נגישות" }).click();
  const sheet = page.getByRole("dialog", { name: "תפריט נגישות" });
  await expect(sheet).toBeVisible();
  const box = await sheet.boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(Math.round((box?.y ?? 0) + (box?.height ?? 0))).toBeGreaterThanOrEqual(height - 2);
  expect(box?.y ?? 0).toBeGreaterThan(0); // a sheet, not the whole screen
  await expect(sheet.getByRole("button", { name: "סגירה של תפריט הנגישות" })).toContainText(
    "סגירה",
  );
  await sheet.getByRole("button", { name: /^ריווח טקסט:/ }).click();
  await expect(page.locator("html")).toHaveClass(/a11y-spacing/);
  expect.soft(await problems(page), "accessibility sheet").toEqual([]);
  await sheet.getByRole("button", { name: "איפוס כל ההתאמות" }).click();
  await sheet.getByRole("button", { name: "סגירה של תפריט הנגישות" }).click();
  await expect(sheet).toBeHidden();
});

test("every screen at phone sizes", async ({ page }, info) => {
  test.skip(info.project.name !== "iphone", "sizes are set by the test itself");
  test.setTimeout(240_000);
  await login(page);
  await createIdea(page, `נייד ${Date.now()}`);
  const itemUrl = page.url();
  try {
    for (const size of SIZES) {
      await page.setViewportSize(size);
      for (const path of [...SCREENS, itemUrl]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
        const label = `${size.width}px ${path === itemUrl ? "item page" : path}`;
        expect.soft(await problems(page), label).toEqual([]);
        expect.soft(await clearOfBottomBar(page), label).toBeNull();
      }
    }
    await page.setViewportSize(LANDSCAPE);
    for (const path of ["/today", "/calendar", itemUrl]) {
      await page.goto(path);
      expect.soft(await problems(page), `landscape ${path}`).toEqual([]);
    }
    await page.setViewportSize(SIZES[1]);
    await page.goto(itemUrl);
  } finally {
    await deleteOpenItem(page);
  }
});
