import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openSection } from "./helpers";

/* Stage 8b: scorecard on the item page, sort by score, and the ranking screen. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("scorecard, sort by score and ranking", async ({ page }, info) => {
  const stamp = `${info.project.name} ${Date.now()}`;
  const name = `ציון ${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  await openSection(page, "כרטיס ציון");
  await page.getByRole("button", { name: "מילוי כרטיס הציון" }).click();
  const answers: [string, number][] = [
    ["צורך אמיתי", 5],
    ["מי משלם", 4],
    ["עלות להגיע לשוק", 2],
    ["רווחיות", 4],
    ["בידול", 3],
    ["סקיילביליות", 5],
    ["עצמאות מהזמן שלך", 1],
  ];
  for (const [question, n] of answers) {
    // the radio itself is visually hidden: tap its visible label, like a person does
    const radio = page.getByRole("radio", { name: `${question}: ${n} מתוך 5` });
    await page.locator("label").filter({ has: radio }).click();
    await expect(radio).toBeChecked();
  }
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(page.getByTestId("score-total")).toHaveText("24 מתוך 35");
  await openSection(page);
  await expect(page.getByText("עדכון כרטיס הציון (24 מתוך 35)")).toBeVisible();

  // the list shows the score and can sort by it
  await page.goto("/items?sort=score");
  await expect(page.getByRole("link", { name: new RegExp(name) })).toContainText("ציון 24/35");
  await expect(page.getByRole("combobox", { name: "מיון" })).toHaveValue("score");

  // ranking: strengths and weaknesses
  await page.goto("/ranking");
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toContainText("24 מתוך 35");
  await expect(row).toContainText("חזק ב: צורך אמיתי, סקיילביליות, מי משלם, רווחיות");
  await expect(row).toContainText("חלש ב: עצמאות מהזמן שלך, עלות להגיע לשוק");

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
