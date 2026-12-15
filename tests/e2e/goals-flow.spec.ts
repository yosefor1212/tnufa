import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection, openTab } from "./helpers";

/*
 * Stage 8a: a measurable goal with a progress bar, and task due dates marked
 * as overdue on the item page, in Today and in reports.
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("goal progress and overdue tasks", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `מטרה ${stamp}`;
  const task = `משימה באיחור ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  // goal: 10 customers by a date, then progress 4 → 40%
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "הוספת מטרה" }).click();
  await page.getByRole("textbox", { name: "המטרה" }).fill("10 לקוחות משלמים");
  await page.getByRole("textbox", { name: "יעד מספרי (לא חובה)" }).fill("10");
  await page.getByRole("textbox", { name: "יחידה (לא חובה)" }).fill("לקוחות");
  await page.getByLabel("תאריך יעד למטרה (לא חובה)").fill("2030-01-31");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  const bar = page.getByRole("progressbar", { name: "התקדמות במטרה" });
  await expect(bar).toHaveAttribute("aria-valuenow", "0");
  await page.getByRole("textbox", { name: "עדכון התקדמות" }).fill("4");
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(bar).toHaveAttribute("aria-valuenow", "40");
  await expect(page.getByText("4 מתוך 10 לקוחות")).toBeVisible();
  await openSection(page);
  await expect(page.getByText(/עדכון התקדמות במטרה: מ־0 ל־4/)).toBeVisible();

  // a task due yesterday is overdue
  await openTab(page, "משימות");
  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(task);
  await page.getByText("עוד אפשרויות").click();
  await page.getByLabel("תאריך יעד (לא חובה)").fill("2020-01-01");
  await page.getByRole("button", { name: "הוספה", exact: true }).click();
  await expect(page.getByText("באיחור · היעד היה 1.1.2020")).toBeVisible();

  // Today: the overdue card offers it; add it
  await page.goto("/today");
  const card = page.getByRole("region", { name: /עבר(ה|ו) את תאריך היעד/ });
  await card.getByRole("button", { name: `הוסף להיום: "${task}"` }).click();
  const openList = page.getByRole("list", { name: "לעבוד עליהן היום" });
  await expect(openList.getByText(task)).toBeVisible();
  await expect(openList.getByText("באיחור · היעד היה 1.1.2020").first()).toBeVisible();

  // Reports: listed as overdue
  await page.goto("/reports?mode=mine&period=week");
  await expect(
    page.getByRole("list", { name: "משימות שעבר תאריך היעד" }).getByText(task),
  ).toBeVisible();

  // the list card shows the goal with its bar
  await page.goto("/items");
  await expect(
    page.getByRole("link", { name: new RegExp(name) }).getByRole("progressbar"),
  ).toHaveAttribute("aria-valuenow", "40");

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
