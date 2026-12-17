import { expect, test, type Page } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";
import { LEGACY_REDIRECTS } from "../../src/lib/legacy-redirects";

/*
 * 17ט: no internal link leads to a 404. Opens every screen (signed out and signed in, the bars,
 * the "עוד" sheet, the settings groups, help), collects every internal link on it, and asks for
 * each one. tests/unit/links.test.ts checks the paths written in the code; this checks what is
 * really on the screens. Old addresses (src/lib/legacy-redirects.ts) must redirect.
 */
const PUBLIC_SCREENS = [
  "/",
  "/login",
  "/signup",
  "/forgot-password",
  "/pricing",
  "/legal/privacy",
  "/legal/terms",
  "/legal/accessibility",
];

const APP_SCREENS = [
  "/today",
  "/today/plan",
  "/items",
  "/items/board",
  "/calendar",
  "/focus",
  "/habits",
  "/reports",
  "/review",
  "/ranking",
  "/ceo",
  "/planner",
  "/assistant",
  "/items/order",
  "/import",
  "/help",
  "/settings",
  "/settings?section=account",
  "/settings?section=notifications",
  "/settings?section=calendar",
  "/settings?section=subscription",
  "/settings?section=accessibility",
  "/settings?section=data",
  "/settings?section=help",
  "/subscription",
  "/share?title=x",
];

/** Never requested: it signs me out. */
const SKIP = [/^\/auth\/signout/, /^\/api\//];

async function internalLinks(page: Page): Promise<string[]> {
  const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href") ?? ""));
  return hrefs
    .filter((h) => h.startsWith("/") && !h.startsWith("//"))
    .map((h) => h.replace(/#.*$/, ""))
    .filter((h) => h && !SKIP.some((s) => s.test(h)));
}

async function visit(page: Page, path: string, found: Map<string, string>) {
  const res = await page.goto(path);
  expect(res?.status(), `the screen ${path} itself`).toBeLessThan(400);
  await page.waitForLoadState("networkidle").catch(() => {});
  for (const link of await internalLinks(page)) if (!found.has(link)) found.set(link, path);
}

async function expectAllWork(page: Page, found: Map<string, string>) {
  expect(found.size, "the crawl found links").toBeGreaterThan(5);
  const broken: string[] = [];
  for (const [link, from] of found) {
    const res = await page.request.get(link, { maxRedirects: 5 });
    if (res.status() >= 400) broken.push(`${link} (on ${from}): ${res.status()}`);
  }
  expect(broken, `broken links:\n${broken.join("\n")}`).toEqual([]);
}

test("signed out: every link on the public screens works", async ({ page }) => {
  test.setTimeout(120_000);
  const found = new Map<string, string>();
  for (const path of PUBLIC_SCREENS) await visit(page, path, found);
  await expectAllWork(page, found);
});

test("old addresses redirect to the right screen", async ({ request }) => {
  for (const [from, to] of LEGACY_REDIRECTS) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    const location = new URL(res.headers()["location"]!, "http://x");
    expect(location.pathname + location.search, from).toBe(to);
  }
});

test.describe("signed in", () => {
  test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

  test("every link on every screen works", async ({ page }, info) => {
    test.setTimeout(240_000);
    const found = new Map<string, string>();
    await login(page);
    for (const path of APP_SCREENS) await visit(page, path, found);

    // the "עוד" sheet (phone) and the accessibility menu
    await page.goto("/today");
    const nav = page.getByRole("navigation", { name: "ניווט ראשי" }).filter({ visible: true });
    if (info.project.name === "iphone") {
      await nav.getByRole("button", { name: "עוד" }).click();
      for (const link of await internalLinks(page)) if (!found.has(link)) found.set(link, "עוד");
      await page.keyboard.press("Escape");
    }
    await page.getByRole("button", { name: "תפריט נגישות" }).click();
    for (const link of await internalLinks(page)) if (!found.has(link)) found.set(link, "נגישות");
    await page.getByRole("button", { name: "סגירה של תפריט הנגישות" }).click();

    // an item page, with its tabs
    const name = `קישורים ${info.project.name} ${Date.now()}`;
    await createIdea(page, name);
    try {
      for (const tab of ["משימות", "פרטים ומטרה", "שיתוף", "היסטוריה"]) {
        await page.getByRole("tab", { name: tab }).click();
        for (const link of await internalLinks(page)) {
          if (!found.has(link)) found.set(link, `פריט (${tab})`);
        }
      }
      await expectAllWork(page, found);
    } finally {
      await deleteOpenItem(page);
    }
  });
});
