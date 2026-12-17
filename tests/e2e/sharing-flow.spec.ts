import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import {
  createIdea,
  deleteOpenItem,
  dismissWelcome,
  hasAccount,
  login,
  password,
  openSection,
  openTab,
} from "./helpers";

/*
 * Acceptance 7: the owner invites a second user as editor; the editor sees the
 * item and completes a task, and the owner sees it. As a viewer the second user
 * can't edit, and a direct API call is blocked too.
 * Needs a second confirmed account: E2E_EMAIL2 / E2E_PASSWORD2.
 */
const email2 = process.env.E2E_EMAIL2;
const password2 = process.env.E2E_PASSWORD2 ?? password;
test.skip(!hasAccount || !email2, "set E2E_EMAIL2 (and E2E_PASSWORD2) for the sharing flow");
test.describe.configure({ mode: "serial" });

function supabaseEnv() {
  const env = Object.fromEntries(
    readFileSync(".env.local", "utf8")
      .split("\n")
      .filter((l) => l.includes("="))
      .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
  );
  // The process env wins (local stack: scripts/local-stack), then .env.local.
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    key:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
      "",
  };
}

async function loginAs(page: Page, user: string, pass: string) {
  await page.getByLabel("אימייל").fill(user);
  await page.getByLabel("סיסמה").fill(pass);
  await page.getByRole("button", { name: "כניסה", exact: true }).click();
}

test("invite, join as editor, complete, downgrade to viewer, remove", async ({ browser }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough (two real accounts)");
  const stamp = Date.now();
  const name = `משותף ${stamp}`;
  const task = `לבדוק ספק ${stamp}`;

  const ownerCtx = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const owner = await ownerCtx.newPage();
  await login(owner);
  await createIdea(owner, name);
  const itemUrl = owner.url();
  const itemId = itemUrl.split("/").pop()!;
  await owner.getByRole("textbox", { name: "הוספת משימה" }).fill(task);
  await owner.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(owner.getByRole("checkbox", { name: `סימון "${task}" כהושלמה` })).toBeVisible();

  // invite (email may not be configured: then the link is shown to copy)
  await openTab(owner, "שיתוף");
  await owner.getByLabel("אימייל").fill(email2!);
  await owner.getByRole("combobox", { name: "הרשאה" }).selectOption("editor");
  await owner.getByRole("button", { name: "שליחת הזמנה" }).click();
  await expect(owner.getByText(new RegExp(`ההזמנה (נשלחה|ל־)`)).first()).toBeVisible();
  await expect(owner.getByText(/הזמנות שממתינות/)).toBeVisible();
  await owner.getByRole("button", { name: "העתקת קישור" }).first().click();
  await expect(owner.getByText("הקישור הועתק")).toBeVisible();
  const link = await owner.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/invite\/[0-9a-f]+$/);

  // the guest opens the link logged out, signs in, and joins
  const guestCtx = await browser.newContext();
  const guest = await guestCtx.newPage();
  await guest.goto(new URL(link).pathname);
  await expect(guest.getByText(`הזמין/ה אותך להצטרף ל"${name}" בתור עורך/ת`)).toBeVisible();
  await guest.getByRole("link", { name: "כניסה" }).click();
  await loginAs(guest, email2!, password2!);
  await guest.waitForURL(/\/invite\//);
  await guest.getByRole("button", { name: "הצטרפות לפריט" }).click();
  await guest.waitForURL(new RegExp(`/items/${itemId}$`));
  await dismissWelcome(guest);
  await guest.getByRole("checkbox", { name: `סימון "${task}" כהושלמה` }).click();
  await openSection(guest);
  await expect(guest.getByRole("listitem").getByText(`השלמת משימה: "${task}"`)).toBeVisible();

  // the owner sees who joined and who completed it
  await owner.reload();
  await expect(owner.getByText(/הושלמה ע"י בודק ב/)).toBeVisible();
  await openSection(owner);
  await expect(
    owner.getByRole("listitem").getByText("בודק ב הצטרף/ה לפריט (עורך/ת)"),
  ).toBeVisible();

  // stage 4: an area of responsibility, visible to the participant (needs migration 0045)
  await openTab(owner, "שיתוף");
  await owner.getByRole("textbox", { name: "תחום אחריות של בודק ב" }).fill("שיווק");
  await owner.getByRole("button", { name: "שמור: תחום אחריות של בודק ב" }).click();
  const saved = owner.getByText("תחום האחריות נשמר");
  const notReady = owner.getByText("תחומי אחריות עוד לא הופעלו");
  await expect(saved.or(notReady)).toBeVisible();
  if (await saved.isVisible()) {
    await guest.reload();
    await openTab(guest, "שיתוף");
    await expect(guest.getByText("אחראי על: שיווק")).toBeVisible();
    await guest.goto(itemUrl);
    await openTab(guest, "משימות");
  }
  await owner.goto(itemUrl);

  // stage 3: the personal report of one participant shows only what they completed
  await owner.goto(`/reports?mode=item&item=${itemId}&period=day`);
  await owner.getByRole("link", { name: "הדוח האישי של בודק ב" }).click();
  await expect(owner.getByRole("heading", { name: "הדוח האישי של בודק ב" })).toBeVisible();
  await expect(owner.getByRole("list", { name: "המשימות שהושלמו" }).getByText(task)).toBeVisible();
  await owner.getByRole("link", { name: "חזרה לדוח של כולם" }).click();
  await expect(owner.getByRole("heading", { name: "הדוח האישי של בודק ב" })).toHaveCount(0);
  await owner.goto(itemUrl);

  // downgrade to viewer: read-only in the UI…
  await openTab(owner, "שיתוף");
  await owner.getByRole("combobox", { name: "הרשאה של בודק ב" }).selectOption("viewer");
  await openSection(owner);
  await expect(owner.getByText('שינוי הרשאה של בודק ב: מ"עורך/ת" ל"צופה"')).toBeVisible();
  await openTab(owner, "שיתוף");
  await guest.reload();
  await expect(guest.getByText("יש לך הרשאת צפייה בלבד בפריט הזה.")).toBeVisible();
  await expect(guest.getByRole("checkbox", { name: `ביטול ההשלמה של "${task}"` })).toBeDisabled();
  await expect(guest.getByRole("textbox", { name: "הוספת משימה" })).toHaveCount(0);

  // …and directly through the API
  const { url, key } = supabaseEnv();
  const api = createClient(url, key, { auth: { persistSession: false } });
  await api.auth.signInWithPassword({ email: email2!, password: password2! });
  const { data: changed } = await api
    .from("tasks")
    .update({ title: "פריצה" })
    .eq("item_id", itemId)
    .select("id");
  expect(changed ?? []).toHaveLength(0);
  const { error: insertError } = await api
    .from("tasks")
    .insert({ item_id: itemId, title: "פריצה" });
  expect(insertError).not.toBeNull();

  // remove the guest: the item is gone for them, also via the API
  await owner.getByRole("button", { name: "הסרה מהפריט: בודק ב" }).click();
  await owner.getByRole("button", { name: "כן, להסיר" }).click();
  await openSection(owner);
  await expect(owner.getByText("הסרת בודק ב מהפריט")).toBeVisible();
  const { data: visible } = await api.from("items").select("id").eq("id", itemId);
  expect(visible ?? []).toHaveLength(0);
  await guest.goto(itemUrl);
  await expect(guest.getByRole("heading", { name: "הפריט לא נמצא" })).toBeVisible();

  await deleteOpenItem(owner);
  await ownerCtx.close();
  await guestCtx.close();
});
