import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection } from "./helpers";

/*
 * Stage 3 part 1: the extended feasibility check. Each answer can be marked "נתון מאומת" or
 * "השערה" with a short explanation, the result says how many rest on a verified fact, and it
 * never promises success.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("feasibility answers are marked as verified or assumption, with an explanation", async ({
  page,
}, info) => {
  const name = `בסיס ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  await page.goto(`${itemUrl}?check=1`);
  const wizard = page.getByRole("dialog", { name: `בדיקת כדאיות: ${name}` });
  await expect(wizard).toBeVisible();

  // question 1: verified, with a note. The default is "השערה".
  const group = wizard.getByRole("group", { name: "על מה התשובה מבוססת?" });
  await expect(group.getByRole("button", { name: "השערה" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(async () => {
    await group.getByRole("button", { name: "נתון מאומת" }).click();
    await expect(group.getByRole("button", { name: "נתון מאומת" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }).toPass();
  await wizard.getByLabel("הסבר קצר (לא חובה)").fill("דיברתי עם 5 לקוחות אפשריים");
  await wizard.getByRole("button", { name: "כואבת ודחופה" }).click();

  const answers = [
    "ברור מי, צריך לבדוק שישלמו",
    "אפשרי בהשקעה סבירה",
    "סכום סביר",
    "שונה בצורה ברורה",
    "גדלים בהרבה פחות עלות",
    "צריך אותי לפעמים",
  ];
  for (const [i, answer] of answers.entries()) {
    await expect(wizard.getByText(`${i + 2} מתוך 7`, { exact: true })).toBeVisible();
    await wizard.getByRole("button", { name: answer, exact: true }).click();
  }
  await expect(wizard).toBeHidden();

  await page.goto(itemUrl);
  await openSection(page, "בדיקת כדאיות");
  const summary = page.getByTestId("basis-summary").filter({ visible: true });
  await expect(summary).toContainText("1 מתוך 7 תשובות מבוססות על נתון מאומת");
  await expect(page.getByText("נתון מאומת: דיברתי עם 5 לקוחות אפשריים")).toBeVisible();
  await expect(page.getByText(/אינו תחזית/).filter({ visible: true })).toBeVisible();

  await deleteOpenItem(page);
});
