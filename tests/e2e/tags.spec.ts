import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openFilters, openTab } from "./helpers";

/* 12ג: tags on an item, a tag filter on the list, and a saved filter. Needs migration 0027. */
test.skip(!hasAccount, "set E2E_EMAIL / E2E_PASSWORD to run against Supabase");

test("tag an item, filter by the tag, save the filter", async ({ page }, info) => {
  const stamp = `${info.project.name.replace(/\s+/g, "")}${Date.now()}`;
  const name = `מתויג ${stamp}`;
  const tag = `ת${stamp}`;
  await login(page);
  await createIdea(page, name);
  const itemUrl = page.url();

  // Too many tags: explained under the field, and what was typed stays.
  await openTab(page, "פרטים ומטרה");
  await page.getByRole("button", { name: "עריכה", exact: true }).click();
  const field = page.getByRole("textbox", { name: "תגיות" });
  const tooMany = Array.from({ length: 11 }, (_, i) => `t${i}`).join(", ");
  await field.fill(tooMany);
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  await expect(field).toHaveAccessibleDescription(/אפשר עד 10 תגיות/);
  await expect(field).toHaveValue(tooMany);
  await field.fill(`${tag}, #ניסוי`);
  await page.getByRole("button", { name: "שמירה", exact: true }).click();
  const tags = page.getByRole("list", { name: "תגיות" }).first();
  await expect(tags).toContainText(tag);
  await expect(tags).toContainText("ניסוי");

  // Filter the list by the tag.
  await page.goto("/items");
  await openFilters(page);
  await page.getByRole("combobox", { name: "תגית" }).selectOption({ label: `#${tag}` });
  await expect(page).toHaveURL(new RegExp(`tag=${encodeURIComponent(tag)}`));
  await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
  await expect(
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { level: 2 }) }),
  ).toHaveCount(1);

  // Save it, leave it, come back with one tap.
  await openFilters(page);
  await page.getByRole("button", { name: "שמירת המסנן" }).click();
  await page.getByRole("textbox", { name: "שם למסנן" }).fill(stamp);
  await page.getByRole("button", { name: "שמירת המסנן" }).click();
  await expect(page.getByText("המסנן נשמר")).toBeVisible();
  const chip = page.getByRole("link", { name: stamp, exact: true });
  await expect(chip).toHaveAttribute("aria-current", "true");
  if (page.viewportSize()!.width < 768) await page.keyboard.press("Escape");
  await page.getByRole("link", { name: "ניקוי סינון" }).click();
  await expect(page).toHaveURL(/\/items$/);
  await openFilters(page);
  await chip.click();
  await expect(page).toHaveURL(new RegExp(`tag=${encodeURIComponent(tag)}`));
  await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();

  await page.getByRole("button", { name: `מחיקה: המסנן "${stamp}"` }).click();
  await expect(chip).toHaveCount(0);

  await page.goto(itemUrl);
  await deleteOpenItem(page);
});
