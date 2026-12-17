import { expect, test } from "@playwright/test";
import { createIdea, deleteOpenItem, hasAccount, login, openTab, openFold } from "./helpers";

/*
 * Stage 3: a real file upload and download. Needs real Supabase Storage and SUPABASE_SECRET_KEY on the
 * server, so it runs only against the live site (set E2E_STORAGE=1); the local stack has no Storage.
 */
test.skip(!hasAccount || !process.env.E2E_STORAGE, "needs real Storage (E2E_STORAGE=1)");

test("upload a file, download the same bytes, delete it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "one run is enough");
  const name = `העלאה ${Date.now()}`;
  const content = `tnufa upload check ${Date.now()}`;
  await login(page);
  await createIdea(page, name);
  try {
    await openTab(page, "פרטים ומטרה");
    await openFold(page, "מסמכים");
    await expect(async () => {
      await page.getByRole("button", { name: "העלאת קובץ" }).click();
      await expect(page.getByLabel("הקובץ (עד 10 מ״ב)")).toBeVisible({ timeout: 2000 });
    }).toPass();
    await page.getByLabel("שם המסמך").fill("בדיקת העלאה");
    await page.getByLabel("הקובץ (עד 10 מ״ב)").setInputFiles({
      name: "בדיקה.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(content),
    });
    await page.getByRole("button", { name: "שמירה", exact: true }).click();
    const download = page.getByRole("link", { name: "הורדת הקובץ: בדיקת העלאה" });
    await expect(download).toBeVisible({ timeout: 20_000 });

    // The download address answers with the very same bytes.
    const res = await page.request.get((await download.getAttribute("href"))!);
    expect(res.ok()).toBe(true);
    expect(await res.text()).toBe(content);

    await page.getByRole("button", { name: "מחיקה: בדיקת העלאה" }).click();
    await expect(download).toHaveCount(0);
  } finally {
    await deleteOpenItem(page);
  }
});
