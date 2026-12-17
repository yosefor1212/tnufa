import { he } from "@/lib/i18n/he";

/**
 * 17ז: a short tour for each screen. Each step points at an element marked data-tour="<anchor>";
 * the texts are in he.tours.screens. A change to a screen updates its tour (CLAUDE.md), and
 * tests/e2e/screen-tours.spec.ts checks that every step finds its element.
 */
export const SCREEN_ANCHORS = {
  today: ["today-hero", "today-list", "today-actions", "quick-add"],
  items: ["page-header", "items-new", "items-body", "items-list"],
  item: ["item-header", "item-check", "item-next", "item-tasks", "item-tabs"],
  calendar: ["page-header", "calendar-views", "calendar-body"],
  focus: ["page-header", "focus-picker", "focus-totals"],
  habits: ["page-header", "habits-new", "habits-list"],
  reports: ["page-header", "reports-period", "reports-body"],
  review: ["page-header", "review-week", "review-top3"],
  ceo: ["page-header", "ceo-numbers", "ceo-businesses"],
  planner: ["page-header", "planner-period", "planner-days"],
  assistant: ["page-header", "assistant-text", "assistant-proposals"],
  ranking: ["page-header", "ranking-list", "ranking-list"],
  order: ["page-header", "order-list", "order-list"],
  import: ["page-header", "import-item", "import-file"],
  settings: ["page-header", "settings-groups", "settings-groups"],
  subscription: ["page-header", "subscription-status", "subscription-cancel"],
} as const satisfies Record<keyof typeof he.tours.screens, readonly string[]>;

export type Screen = keyof typeof SCREEN_ANCHORS;
export const SCREENS = Object.keys(SCREEN_ANCHORS) as Screen[];

const UUID = /^\/items\/[0-9a-f-]{36}$/i;

/** Which screen's tour belongs to this address; null = none. */
export function screenOf(pathname: string | null): Screen | null {
  if (!pathname) return null;
  if (UUID.test(pathname)) return "item";
  const name = pathname.replace(/^\//, "").replace(/\/$/, "");
  if (name === "items/order") return "order";
  return SCREENS.find((s) => s === name && s !== "item") ?? null;
}

/** The steps of a screen's tour: anchor + texts. */
export function screenSteps(screen: Screen) {
  return SCREEN_ANCHORS[screen].map((anchor, i) => ({
    anchor,
    ...he.tours.screens[screen].steps[i],
  }));
}

/** Screens whose tour was offered (once each), kept on this device. */
export const SEEN_KEY = "tnufa-screen-tours";

export function seenScreens(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.map(String) : raw === "all" ? SCREENS : []);
  } catch {
    return new Set();
  }
}

export function markSeen(screen: Screen) {
  try {
    const seen = seenScreens();
    if (seen.has("all")) return;
    seen.add(screen);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
  } catch {
    /* storage unavailable: offered again next time */
  }
}

export const isSeen = (screen: Screen) => {
  const seen = seenScreens();
  return seen.has(screen) || seen.has("all");
};
