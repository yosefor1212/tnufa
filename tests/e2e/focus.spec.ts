import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 14א, 17ז: "טיימר ריכוז". The clock is faked, so the minutes pass at once. Saving needs 0029. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("focus timer: 25 minutes +5 on an item, saved, a break, shown in the report", async ({
  page,
}, info) => {
  const name = `פוקוס ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  // The server accepts no more minutes than really passed: start the page's clock 31 minutes ago.
  await page.clock.install({ time: Date.now() - 31 * 60_000 });
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.getByRole("link", { name: "טיימר ריכוז לפריט" }).click();
    await expect(page.getByRole("heading", { name: "טיימר ריכוז", level: 1 })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "על מה עובדים?" })).toHaveValue(
      itemUrl.split("/").pop()!,
    );
    await page
      .getByRole("group", { name: "כמה זמן?" })
      .getByRole("button", { name: "25 דקות" })
      .click();
    await page.getByRole("button", { name: "התחלה · 25 דקות" }).click();
    await expect(page.getByRole("timer")).toHaveText(/^2[45]:\d\d$/);
    await page.getByRole("button", { name: "+5 דקות" }).click();
    await expect(page.getByRole("timer")).toHaveText(/^(29|30):\d\d$/);
    await expect(page.getByText(`עובדים על: ${name}`)).toBeVisible();

    // the timer survives a reload
    await page.reload();
    await expect(page.getByRole("timer")).toBeVisible();

    await page.clock.runFor(30 * 60_000 + 2000);
    await expect(
      page.getByRole("status").filter({ hasText: `נשמרו 30 דקות של ריכוז על "${name}"` }),
    ).toBeVisible();
    // a 5-minute break is offered (not saved); the last choice is remembered
    await page.getByRole("button", { name: "הפסקה של 5 דקות" }).click();
    await expect(page.getByRole("timer")).toHaveText(/^0[45]:\d\d$/);
    await page.getByRole("button", { name: "עוד סבב" }).click();
    await expect(page.getByRole("status").filter({ hasText: "ההפסקה נגמרה" })).toBeVisible();
    await expect(page.getByRole("button", { name: "25 דקות הבחירה האחרונה" })).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.getByRole("list", { name: "השבוע לפי פריט" })).toContainText(
      `${name}: 30 דקות`,
    );

    // the item's report shows my focus time
    await page.goto(`/reports?mode=item&item=${itemUrl.split("/").pop()}&period=week`);
    await expect(page.getByTestId("report-focus")).toHaveText("סך הכול 30 דקות");
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("focus timer: another length, cancel saves nothing", async ({ page }) => {
  await page.clock.install();
  await login(page);
  await page.goto("/focus");
  const other = page.getByRole("spinbutton", { name: /זמן אחר/ });
  await other.fill("3");
  await page.getByRole("button", { name: "התחלה", exact: true }).click();
  await expect(page.getByText("אפשר לבחור בין 5 ל־180 דקות.")).toBeVisible();
  await other.fill("40");
  // 17ט: the field only picks the length; the one big button starts
  await page.getByRole("button", { name: "התחלה · 40 דקות" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^(39|40):\d\d$/);
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "ביטול בלי שמירה" }).click();
  await expect(page.getByRole("status").filter({ hasText: "הטיימר בוטל." })).toBeVisible();
  // 40 is remembered in the "זמן אחר" field
  await expect(other).toHaveValue("40");
});
