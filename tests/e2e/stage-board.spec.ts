import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login } from "./helpers";

/* 13ב: the stage board. Move with the stage buttons (keyboard) and by dragging. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("stage board: move an item with the buttons and by dragging", async ({ page }, info) => {
  const name = `לוח ${info.project.name.replace(/\s+/g, "")} ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();
  try {
    await page.goto("/items");
    await page.getByRole("link", { name: "לוח שלבים" }).click();
    await expect(page.getByRole("heading", { name: "לוח שלבים", level: 1 })).toBeVisible();

    const column = (stage: string) =>
      page.locator("section").filter({
        has: page.getByRole("heading", { name: new RegExp(`^${stage}`), level: 2 }),
      });
    const card = (stage: string) => column(stage).getByRole("listitem").filter({ hasText: name });
    await expect(card("רעיון")).toBeVisible();

    // keyboard: the "בבדיקה" button on the card
    await card("רעיון")
      .getByRole("button", { name: `בבדיקה: העברת "${name}" לשלב הזה` })
      .press("Enter");
    await expect(
      page.getByRole("status").filter({ hasText: `"${name}" הועבר לשלב "בבדיקה"` }),
    ).toBeVisible();
    await expect(card("בבדיקה")).toBeVisible();

    // drag to "בהקמה" (desktop: columns side by side). On a phone the columns stack: the button.
    const from = card("בבדיקה");
    if (info.project.name === "desktop") {
      await from.scrollIntoViewIfNeeded();
      const a = (await from.getByRole("paragraph").first().boundingBox())!;
      const b = (await column("בהקמה").getByRole("heading", { level: 2 }).boundingBox())!;
      await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await page.mouse.down();
      await page.mouse.move(a.x + a.width / 2 + 10, a.y + a.height / 2 + 10, { steps: 3 });
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 10 });
      await page.mouse.up();
    } else {
      await from.getByRole("button", { name: `בהקמה: העברת "${name}" לשלב הזה` }).click();
    }
    await expect(card("בהקמה")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: `הועבר לשלב "בהקמה"` })).toBeVisible();

    // the item page shows the new stage
    await page.goto(itemUrl);
    await expect(page.getByRole("combobox", { name: "שלב" })).toHaveValue("building");
  } finally {
    await page.goto(itemUrl);
    await deleteOpenItem(page);
  }
});
