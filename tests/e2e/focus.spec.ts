import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 14א: the focus timer. The clock is faked, so 25 minutes pass at once. Saving needs 0029. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("focus timer: 25 minutes on an item, saved and shown in the report", async ({
  page,
}, info) => {
  const name = `פוקוס ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  // The server accepts no more minutes than really passed: start the page's clock 26 minutes ago.
  await page.clock.install({ time: Date.now() - 26 * 60_000 });
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.getByRole("link", { name: "פוקוס על הפריט" }).click();
    await expect(page.getByRole("heading", { name: "פוקוס", level: 1 })).toBeVisible();
    await expect(page.getByRole("combobox", { name: "על מה עובדים?" })).toHaveValue(
      itemUrl.split("/").pop()!,
    );
    await page.getByRole("button", { name: "25 דקות: התחלת פוקוס" }).click();
    await expect(page.getByRole("timer")).toHaveText(/^2[45]:\d\d$/);
    await expect(page.getByText(`עובדים על: ${name}`)).toBeVisible();

    // the timer survives a reload
    await page.reload();
    await expect(page.getByRole("timer")).toBeVisible();

    await page.clock.runFor(25 * 60_000 + 2000);
    await expect(
      page.getByRole("status").filter({ hasText: `נשמרו 25 דקות פוקוס על "${name}"` }),
    ).toBeVisible();
    await expect(page.getByRole("timer")).toHaveCount(0);
    await expect(page.getByRole("list", { name: "השבוע לפי פריט" })).toContainText(
      `${name}: 25 דקות`,
    );

    // the item's report shows my focus time
    await page.goto(`/reports?mode=item&item=${itemUrl.split("/").pop()}&period=week`);
    await expect(page.getByTestId("report-focus")).toHaveText("סך הכול 25 דקות");
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});

test("focus timer: cancel saves nothing", async ({ page }) => {
  await page.clock.install();
  await login(page);
  await page.goto("/focus");
  await page.getByRole("button", { name: "50 דקות: התחלת פוקוס" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button", { name: "ביטול בלי שמירה" }).click();
  await expect(page.getByRole("status").filter({ hasText: "הטיימר בוטל." })).toBeVisible();
  await expect(page.getByRole("button", { name: "50 דקות: התחלת פוקוס" })).toBeVisible();
});
