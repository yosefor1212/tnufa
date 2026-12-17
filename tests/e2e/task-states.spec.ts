import { expect, test, type Page } from "@playwright/test";
import { createIdea, hasAccount, login } from "./helpers";

/* Stage 2 part 1: task states (waiting + reason, cancelled) and dependencies. Needs migration 0034. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

async function addTask(page: Page, title: string) {
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByRole("button", { name: `עריכה: "${title}"` })).toBeVisible();
}

const rowOf = (page: Page, title: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("checkbox", { name: `סימון "${title}" כהושלמה` }) });

test("a task waits for another until it is done", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const first = `ראשונה ${stamp}`;
  const second = `שנייה ${stamp}`;
  await login(page);
  await createIdea(page, `תלות ${stamp}`);
  await addTask(page, first);
  await addTask(page, second);

  const row = rowOf(page, second);
  await row.getByRole("button", { name: `עריכה: "${second}"` }).click();
  await row.getByRole("checkbox", { name: first }).check();
  await row.getByRole("button", { name: "שמור תלות" }).click();
  await expect(row.getByText(`מחכה ל: ${first}`)).toBeVisible();

  // Finishing the first one frees the second: "אפשר עכשיו".
  await rowOf(page, first)
    .getByRole("checkbox", { name: `סימון "${first}" כהושלמה` })
    .check();
  await expect(rowOf(page, second).getByText("אפשר עכשיו")).toBeVisible();
});

test("waiting with a reason, then cancelling and reopening", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const title = `מצב ${stamp}`;
  await login(page);
  await createIdea(page, `מצבים ${stamp}`);
  await addTask(page, title);

  const row = rowOf(page, title);
  await row.getByRole("button", { name: `עריכה: "${title}"` }).click();
  await row.getByRole("combobox", { name: "מצב המשימה" }).selectOption("waiting");
  await row.getByRole("combobox", { name: "למה היא ממתינה?" }).selectOption("partner");
  await row.getByRole("textbox", { name: "מי ומה נדרש" }).fill("דנה שולחת חוזה");
  await row.getByRole("button", { name: "שמור מצב" }).click();
  await expect(row.getByText("ממתינה: מחכה לשותף")).toBeVisible();

  // Cancelled tasks leave the open list and wait in their own section.
  await row.getByRole("button", { name: `עריכה: "${title}"` }).click();
  await row.getByRole("button", { name: "בטל את המשימה" }).click();
  const section = page.getByRole("list", { name: "משימות שבוטלו" });
  await expect(section.getByRole("button", { name: `עריכה: "${title}"` })).toBeVisible();

  await section.getByRole("button", { name: `עריכה: "${title}"` }).click();
  await page.getByRole("button", { name: "החזר לביצוע" }).click();
  await expect(rowOf(page, title)).toBeVisible();
});
