import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab, openFold } from "./helpers";

/* Stage 3 part 2: basic financial tracking of an item (income, expenses, balance). */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("an item keeps income and expenses with a balance", async ({ page }, info) => {
  const name = `כספים ${info.project.name} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  await openTab(page, "פרטים ומטרה");
  await openFold(page, "כספים");

  const add = async (kind: "הכנסות" | "הוצאות", amount: string, note: string) => {
    await expect(async () => {
      await page.getByRole("button", { name: "הוספת הכנסה או הוצאה" }).click();
      await expect(page.getByRole("button", { name: kind, exact: true })).toBeVisible({
        timeout: 2000,
      });
    }).toPass();
    await page.getByRole("button", { name: kind, exact: true }).click();
    await page.getByLabel("סכום בש״ח").fill(amount);
    await page.getByLabel("הערה (לא חובה)").fill(note);
    await page.getByRole("button", { name: "שמירה", exact: true }).click();
    await expect(
      page.getByRole("list", { name: "התנועות האחרונות" }).getByText(note),
    ).toBeVisible();
  };

  await add("הכנסות", "1,250.50", "לקוח ראשון");
  await add("הוצאות", "300", "דומיין");

  const totals = page.getByTestId("finance-totals");
  await expect(totals).toContainText("1,250.5 ₪");
  await expect(totals).toContainText("300 ₪");
  await expect(totals).toContainText("950.5 ₪");

  // an invalid amount is refused with a message
  await page.getByRole("button", { name: "הוספת הכנסה או הוצאה" }).click();
  await page.getByLabel("סכום בש״ח").fill("abc");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByText("הכנס סכום חיובי, עד שתי ספרות אחרי הנקודה.")).toBeVisible();
  await page.getByRole("button", { name: "ביטול" }).click();

  // deleting an entry updates the balance
  await page.getByRole("button", { name: /^מחיקה: דומיין/ }).click();
  await expect(totals).toContainText("1,250.5 ₪");
  await expect(page.getByText("דומיין")).toHaveCount(0);

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
