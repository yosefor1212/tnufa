import { expect, test, type Locator } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/*
 * Stage 9b: "remind me on my phone" on a task, the reminders job that sends due reminders,
 * and "add to calendar" (.ics with a built-in alert).
 */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

const chip = (group: Locator, name: string) =>
  group.locator("label").filter({ has: group.page().getByRole("radio", { name, exact: true }) });

/** Israel time a couple of minutes ago, "HH:MM" (the test account's time zone). */
function minutesAgoInIsrael(minutes: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jerusalem",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(Date.now() - minutes * 60_000));
}

test("phone reminder and add to calendar", async ({ page, request }, info) => {
  const time = minutesAgoInIsrael(2);
  test.skip(time < "00:05", "just after midnight 'today' is ambiguous");
  const stamp = `${info.project.name} ${Date.now()}`;
  const task = `תזכורת ${stamp}`;
  await login(page);
  await createIdea(page, `תזכורות ${stamp}`);

  await page.getByRole("textbox", { name: "הוספת משימה" }).fill(task);
  await page.getByText("עוד אפשרויות").click();
  const reminder = page.getByRole("checkbox", { name: "תזכיר לי בטלפון" });
  await expect(reminder).toBeDisabled(); // no day yet
  await page.getByRole("group", { name: "מתי לבצע" }).getByText("היום", { exact: true }).click();
  await reminder.check();
  // without an hour only "in the morning" is possible
  const when = page.getByRole("group", { name: "מתי להזכיר" });
  await expect(when.getByRole("radio", { name: "בזמן" })).toBeDisabled();
  await page.getByLabel("שעה (לא חובה)").fill(time);
  await chip(when, "בזמן").click();
  await page.getByRole("button", { name: "הוספה", exact: true }).click();

  const row = page
    .getByRole("list", { name: "משימות" })
    .getByRole("listitem")
    .filter({ hasText: task });
  await expect(row).toContainText("תזכורת: בזמן");

  // add to calendar: a .ics file with an alert at the time
  await row.getByRole("button", { name: `עריכה: "${task}"` }).click();
  const link = page.getByRole("link", { name: `הוספה ליומן: "${task}"` });
  const res = await request.get((await link.getAttribute("href"))!, {
    headers: {
      cookie: (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; "),
    },
  });
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("text/calendar");
  const ics = await res.text();
  expect(ics).toContain("BEGIN:VEVENT");
  expect(ics).toContain("TRIGGER:PT0M");
  await page.getByRole("button", { name: "ביטול" }).click();

  // the reminders job sends what's due (one project only: both would race for the same job)
  const secret = process.env.CRON_SECRET;
  if (secret && info.project.name === "desktop") {
    expect((await request.get("/api/cron/reminders")).status()).toBe(401);
    const job = await request.get("/api/cron/reminders", {
      headers: { authorization: `Bearer ${secret}` },
    });
    expect(job.status()).toBe(200);
    const body = (await job.json()) as { ok: boolean; reminders: { due: number } };
    expect(body.ok).toBe(true);
    expect(body.reminders.due).toBeGreaterThanOrEqual(1);
  }

  await deleteOpenItem(page);
});
