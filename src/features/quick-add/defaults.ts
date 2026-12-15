/**
 * Quick add's starting point (17ב), by the screen it was opened from. Pure, for the tests.
 * Task screens (today, calendar, focus, habits, an item page) open the task tab; the rest the idea tab.
 * The item: the open item page, else the last one used (on this device), else "כללי".
 */
export type QuickMode = "idea" | "task";

const TASK_SCREENS = ["/today", "/calendar", "/focus", "/habits"];
const ITEM_PAGE = /^\/items\/([0-9a-f-]{36})(?:\/|$)/i;

export const LAST_ITEM_KEY = "tnufa:quick-add-item";

export function modeForPath(path: string): QuickMode {
  if (ITEM_PAGE.test(path)) return "task";
  return TASK_SCREENS.some((p) => path === p || path.startsWith(`${p}/`)) ? "task" : "idea";
}

export function defaultItemFor(
  path: string,
  items: { id: string }[],
  generalId: string | null,
  last: string | null,
): string {
  const has = (id: string | null | undefined): id is string =>
    !!id && items.some((i) => i.id === id);
  const page = ITEM_PAGE.exec(path)?.[1];
  if (has(page)) return page;
  if (has(last)) return last;
  if (has(generalId)) return generalId;
  return "";
}
