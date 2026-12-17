import { expect, test, type Page } from "@playwright/test";
import {
  createIdea,
  deleteOpenItem,
  dismissWelcome,
  hasAccount,
  login,
  openTab,
  password,
} from "./helpers";

const email2 = process.env.E2E_EMAIL2;
const password2 = process.env.E2E_PASSWORD2 ?? password;

/** Saves the access editor and waits for the server to answer (other "saved" messages are on the page too). */
async function saveAccess(page: Page) {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.ok()),
    page.getByRole("button", { name: "שמירת ההרשאות" }).click(),
  ]);
}

async function addTask(page: Page, title: string, project?: string) {
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  if (project) {
    await page.getByText("עוד אפשרויות").click();
    await page.getByLabel("פרויקט", { exact: true }).selectOption({ label: project });
  }
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` })).toBeVisible();
}

/* Stage 3: permissions per project. The owner restricts a project; it is marked and still works for them. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("the owner restricts a project to chosen participants", async ({ page }, info) => {
  const name = `הרשאות ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await page.getByRole("button", { name: /^פרויקטים · / }).click();
    await page.getByRole("textbox", { name: "פרויקט חדש" }).fill("כספים");
    await page.getByRole("button", { name: "הוספת פרויקט" }).click();
    await expect(page.getByRole("heading", { name: /^כספים/, level: 3 })).toBeVisible();

    await page.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" }).check();
    // Alone in the item: nobody else to choose from, and a clear sentence says so.
    await expect(page.getByText("אין עוד משתתפים בפריט")).toBeVisible();
    await saveAccess(page);

    await page.reload();
    await page.getByRole("button", { name: /^פרויקטים · / }).click();
    await expect(page.getByText("מוגבל", { exact: true })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" })).toBeChecked();
  } finally {
    await deleteOpenItem(page);
  }
});

test("a participant outside a restricted project does not see its tasks; the owner does", async ({
  browser,
}, info) => {
  test.skip(!email2, "set E2E_EMAIL2 (and E2E_PASSWORD2) for two accounts");
  test.skip(info.project.name !== "desktop", "one run is enough (two real accounts)");
  const stamp = Date.now();
  const name = `מוגבל ${stamp}`;
  const secret = `משימה סודית ${stamp}`;
  const open = `משימה פתוחה ${stamp}`;

  const ownerCtx = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const owner = await ownerCtx.newPage();
  await login(owner);
  await createIdea(owner, name);
  const itemUrl = owner.url();
  try {
    await owner.getByRole("button", { name: /^פרויקטים · / }).click();
    await owner.getByRole("textbox", { name: "פרויקט חדש" }).fill("כספים");
    await owner.getByRole("button", { name: "הוספת פרויקט" }).click();
    await expect(owner.getByRole("heading", { name: /^כספים/, level: 3 })).toBeVisible();
    await addTask(owner, secret, "כספים");
    await addTask(owner, open);

    // invite the second account as an editor
    await openTab(owner, "שיתוף");
    await owner.getByLabel("אימייל").fill(email2!);
    await owner.getByRole("combobox", { name: "הרשאה" }).selectOption("editor");
    await owner.getByRole("button", { name: "שליחת הזמנה" }).click();
    await owner.getByRole("button", { name: "העתקת קישור" }).first().click();
    const link = await owner.evaluate(() => navigator.clipboard.readText());

    const guestCtx = await browser.newContext();
    const guest = await guestCtx.newPage();
    await guest.goto(new URL(link).pathname);
    await guest.getByRole("link", { name: "כניסה" }).click();
    await guest.getByLabel("אימייל").fill(email2!);
    await guest.getByLabel("סיסמה").fill(password2!);
    await guest.getByRole("button", { name: "כניסה", exact: true }).click();
    await guest.waitForURL(/\/invite\//);
    await guest.getByRole("button", { name: "הצטרפות לפריט" }).click();
    await guest.waitForURL(itemUrl);
    await dismissWelcome(guest);
    const secretBox = guest.getByRole("checkbox", { name: `סימון "${secret}" כהושלמה` });
    const openBox = guest.getByRole("checkbox", { name: `סימון "${open}" כהושלמה` });
    await expect(secretBox).toBeVisible();

    // the owner restricts the project, choosing nobody: the guest no longer sees its task
    await owner.goto(itemUrl);
    await owner.getByRole("button", { name: /^פרויקטים · / }).click();
    await owner.getByRole("checkbox", { name: "מוגבל למשתתפים שנבחרו" }).check();
    await saveAccess(owner);
    await guest.reload();
    await expect(openBox).toBeVisible();
    await expect(secretBox).toHaveCount(0);
    await expect(guest.getByText(secret)).toHaveCount(0);
    // the owner still sees both
    await owner.reload();
    await expect(owner.getByRole("checkbox", { name: `סימון "${secret}" כהושלמה` })).toBeVisible();

    // choosing the guest brings it back
    await owner.getByRole("button", { name: /^פרויקטים · / }).click();
    await owner.getByRole("checkbox", { name: /^בודק ב/ }).check();
    await saveAccess(owner);
    await guest.reload();
    await expect(secretBox).toBeVisible();
    await guestCtx.close();
  } finally {
    await owner.goto(itemUrl);
    await deleteOpenItem(owner);
    await ownerCtx.close();
  }
});
