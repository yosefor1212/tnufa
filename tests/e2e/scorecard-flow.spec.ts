import { expect, test, type Page } from "@playwright/test";
import {
  createIdea,
  deleteOpenItem,
  hasAccount,
  login,
  openFilters,
  openSection,
  openTab,
} from "./helpers";

/*
 * Stage 8b, redone in 17ז: "בדיקת כדאיות" (a wizard, one question per screen, answers in words),
 * the result (score out of 100, a sentence, the next step as a task), sort by score, and
 * "איזה רעיון הכי שווה" with "לבדוק עכשיו".
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

/** Answers by their words; null = "לא יודע/ת, דלג". */
async function answerAll(page: Page, name: string, answers: (string | null)[]) {
  const wizard = page.getByRole("dialog", { name: `בדיקת כדאיות: ${name}` });
  await expect(wizard).toBeVisible();
  for (const [i, answer] of answers.entries()) {
    await expect(wizard.getByText(`${i + 1} מתוך 7`, { exact: true })).toBeVisible();
    if (answer === null) await wizard.getByRole("button", { name: "לא יודע/ת, דלג" }).click();
    else await wizard.getByRole("button", { name: answer, exact: true }).click();
  }
  await expect(wizard).toBeHidden();
}

test("feasibility check, sort by score and which idea is worth most", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `כדאיות ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  // not checked yet: "לבדוק עכשיו" in the ranking opens the wizard on the item page
  await page.goto("/ranking");
  await expect(page.getByRole("heading", { name: "איזה רעיון הכי שווה", level: 1 })).toBeVisible();
  await page.getByRole("link", { name: `לבדוק עכשיו: "${name}"` }).click();
  const wizard = page.getByRole("dialog", { name: `בדיקת כדאיות: ${name}` });
  await expect(wizard).toBeVisible();
  // "חזרה" goes back one question
  await wizard.getByRole("button", { name: "כואבת ודחופה" }).click();
  await expect(wizard.getByText("2 מתוך 7", { exact: true })).toBeVisible();
  await wizard.getByRole("button", { name: "חזרה" }).click();
  await expect(wizard.getByRole("button", { name: "כואבת ודחופה" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await answerAll(page, name, [
    "כואבת ודחופה", // 5
    "ברור מי, צריך לבדוק שישלמו", // 4
    "דורש השקעה גדולה", // 2
    "סכום סביר", // 4
    null, // skipped
    "כמעט בלי עלות לכל לקוח נוסף", // 5
    "רק כשאני שם", // 1
  ]);

  // the result: 6 answers, average 3.5 → 63 out of 100, "check more", the weakest part's next step
  await openSection(page, "בדיקת כדאיות");
  // (the ranking page stays in the DOM, hidden, after a client navigation: visible only)
  await expect(page.getByTestId("score-total").filter({ visible: true })).toHaveText("63 מתוך 100");
  await expect(page.getByText("כדאי לבדוק עוד לפני שמשקיעים").first()).toBeVisible();
  const next = "לבחור משימה אחת שחוזרת על עצמה ולכתוב איך עושים אותה, כדי שמישהו אחר יוכל";
  await expect(page.getByText(next).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "הוספה כמשימה" }).click();
  await expect(page.getByText("נוספה למשימות")).toBeVisible();
  await openTab(page, "משימות");
  await expect(page.getByRole("checkbox", { name: `סימון "${next}" כהושלמה` })).toBeVisible();

  // the list shows the score and can sort by it
  await page.goto("/items?sort=score");
  await openFilters(page);
  await expect(page.getByRole("link", { name: new RegExp(name) })).toContainText("כדאיות 63/100");
  await expect(page.getByRole("combobox", { name: "מיון" })).toHaveValue("score");

  // the ranking: a card with the score, the sentence and the next step
  await page.goto("/ranking");
  const card = page.getByRole("listitem").filter({ hasText: name });
  await expect(card).toContainText("63 מתוך 100");
  await expect(card).toContainText("כדאי לבדוק עוד לפני שמשקיעים");
  await expect(card).toContainText(next);

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
