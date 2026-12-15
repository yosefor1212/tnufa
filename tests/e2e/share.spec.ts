import { expect, test } from "@playwright/test";
import {
  createIdea,
  deleteOpenItem,
  dismissWelcome,
  email,
  hasAccount,
  login,
  password,
  openTab,
} from "./helpers";

/* 15ב: PWA Share Target. Other apps open /share?title=&text=&url= (manifest share_target). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the manifest declares the share target", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.share_target).toEqual({
    action: "/share",
    method: "GET",
    params: { title: "title", text: "text", url: "url" },
  });
});

test("share: a link from another app becomes a new idea; signed out, it survives the login", async ({
  page,
}, info) => {
  const name = `שיתוף ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  const query = new URLSearchParams({
    title: name,
    text: "שווה לבדוק https://example.com/shared",
  }).toString();
  // signed out: the login page keeps where we were going, query included
  await page.goto(`/share?${query}`);
  await expect(page).toHaveURL(/\/login\?next=/);
  await page.getByLabel("אימייל").fill(email!);
  await page.getByLabel("סיסמה").fill(password!);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
  await expect(page).toHaveURL(/\/share\?/);
  await dismissWelcome(page);
  await expect(page.getByRole("heading", { name: "שמירה מתוך שיתוף", level: 1 })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "שם" })).toHaveValue(name);
  await expect(page.getByRole("textbox", { name: "פרטים" })).toHaveValue(
    "שווה לבדוק\nhttps://example.com/shared",
  );
  await page.getByRole("button", { name: "שמירה" }).click();
  await page.waitForURL(/\/items\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
  await openTab(page, "פרטים ומטרה");
  await expect(page.getByRole("link", { name: "https://example.com/shared" })).toBeVisible();
  await deleteOpenItem(page);
});

test("share: as a task on an item, with the link in its title", async ({ page }, info) => {
  const item = `יעד שיתוף ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  await login(page);
  await createIdea(page, item);
  const itemUrl = page.url();
  try {
    await page.goto(
      `/share?${new URLSearchParams({ text: "לקרוא מאמר", url: "https://example.com/read" })}`,
    );
    await page.getByRole("radio", { name: "משימה בפריט קיים" }).check();
    // no item chosen: the error points at the field, what was typed stays
    await page.getByRole("button", { name: "שמירה" }).click();
    await expect(page.getByRole("combobox", { name: "פריט" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: "המשימה" })).toHaveValue("לקרוא מאמר");
    const picker = page.getByRole("combobox", { name: "פריט" });
    const value = await picker.locator("option", { hasText: item }).getAttribute("value");
    await picker.selectOption(value!);
    await page.getByRole("button", { name: "שמירה" }).click();
    await page.waitForURL(itemUrl);
    await expect(
      page.getByRole("checkbox", { name: 'סימון "לקרוא מאמר https://example.com/read" כהושלמה' }),
    ).toBeVisible();
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("share: nothing shared explains how sharing works", async ({ page }) => {
  await login(page);
  await page.goto("/share");
  await expect(page.getByText("לא הגיע תוכן לשיתוף.")).toBeVisible();
});
