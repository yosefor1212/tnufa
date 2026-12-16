import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 11c: the personal calendar link. One link per account, so desktop only
 * (renewing in two projects at once would cut each other's link).
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("calendar link: tasks with a day, filters, renewing", async ({ page, request }, info) => {
  test.skip(info.project.name !== "desktop", "one link per account");
  const stamp = Date.now();
  const timed = `ביומן ${stamp}`;
  const allDay = `כל היום ${stamp}`;
  await login(page);
  await createIdea(page, `יומן ${stamp}`);
  for (const [title, time] of [
    [timed, "09:30"],
    [allDay, ""],
  ]) {
    await page.getByRole("textbox", { name: "הוספת משימה" }).fill(title);
    const when = page.getByRole("group", { name: "מתי לבצע" });
    if (!(await when.isVisible())) await page.getByText("עוד אפשרויות").click();
    await page.getByRole("group", { name: "מתי לבצע" }).getByText("מחר", { exact: true }).click();
    if (time) await page.getByLabel("שעה (לא חובה)").fill(time);
    await page.getByRole("button", { name: "הוספה", exact: true }).click();
    await expect(page.getByRole("list", { name: "משימות" }).getByText(title)).toBeVisible();
  }

  const itemUrl = page.url();
  await page.goto("/settings?section=calendar");
  const card = page
    .locator("section, div")
    .filter({ has: page.getByRole("heading", { name: "יומן", exact: true }) })
    .last();
  const make = card.getByRole("button", { name: /^(יצירת קישור ליומן|חידוש הקישור)$/ });
  await make.click();
  const link = card.getByRole("textbox", { name: "הקישור שלך ליומן" });
  await expect(link).toHaveValue(/\/api\/calendar\/[0-9a-f-]{36}\.ics$/);
  const url = await link.inputValue();

  const all = await (await request.get(url)).text();
  expect(all).toContain("BEGIN:VCALENDAR");
  expect(all).toContain(`SUMMARY:ביומן ${stamp}`);
  expect(all).toContain(`SUMMARY:כל היום ${stamp}`);

  await card.getByRole("checkbox", { name: "רק משימות עם שעה" }).check();
  await expect(link).toHaveValue(/\?timed=1$/);
  const onlyTimed = await (await request.get(await link.inputValue())).text();
  expect(onlyTimed).toContain(`SUMMARY:ביומן ${stamp}`);
  expect(onlyTimed).not.toContain(`SUMMARY:כל היום ${stamp}`);

  // renewing: the old link stops at once
  await card.getByRole("button", { name: "חידוש הקישור" }).click();
  await expect(card.getByText("נוצר קישור חדש. הקודם כבר לא עובד.")).toBeVisible();
  await expect(link).not.toHaveValue(new RegExp(url.split("/").pop()!.replace(".", "\\.")));
  expect((await request.get(url)).status()).toBe(404);

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});

test("Google Calendar sync is off for now (11d)", async ({ page }) => {
  await login(page);
  const res = await page.request.get("/api/calendar-sync/google/start");
  expect(res.status()).toBe(503);
});
