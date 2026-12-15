import { heA11y as t } from "@/lib/i18n/he-a11y";
import { DEFAULT_PREFS, THEMES, TOGGLES, type A11yPrefs, type A11yToggle } from "./prefs";

/**
 * 17ד: the tiles of the accessibility menu. A graded tile steps through its levels on each
 * press; an on/off tile flips. Pure: the panel, its tests and the status line share it.
 */
export type GradedKey = "text" | "theme" | "saturation";
export type TileKey = GradedKey | A11yToggle;

export const TILE_ORDER: readonly TileKey[] = [
  "text",
  "theme",
  "contrast",
  "saturation",
  "links",
  "readable",
  "spacing",
  "lineHeight",
  "align",
  "noMotion",
  "hideImages",
  "bigCursor",
  "readingBar",
  "focus",
];

const isToggle = (key: TileKey): key is A11yToggle => (TOGGLES as readonly string[]).includes(key);

export function tileLabel(key: TileKey): string {
  return isToggle(key) ? t[key] : t[key].label;
}

/** The levels a tile can show (on/off tiles: "כבוי", "פעיל"). */
export function tileLevels(key: TileKey): readonly string[] {
  return isToggle(key) ? [t.off, t.on] : t[key].levels;
}

export function tileLevel(p: A11yPrefs, key: TileKey): number {
  if (key === "theme") return THEMES.indexOf(p.theme);
  if (isToggle(key)) return p[key] ? 1 : 0;
  return p[key];
}

export function tileState(p: A11yPrefs, key: TileKey): string {
  return tileLevels(key)[tileLevel(p, key)] ?? "";
}

/** A tile is "active" when it is not at the default. */
export function tileActive(p: A11yPrefs, key: TileKey): boolean {
  return tileLevel(p, key) !== tileLevel(DEFAULT_PREFS, key);
}

export function isGraded(key: TileKey): key is GradedKey {
  return !isToggle(key);
}

/** The settings after pressing a tile once. */
export function pressTile(p: A11yPrefs, key: TileKey): A11yPrefs {
  if (isToggle(key)) return { ...p, [key]: !p[key] };
  const next = (tileLevel(p, key) + 1) % tileLevels(key).length;
  if (key === "theme") return { ...p, theme: THEMES[next] ?? "auto" };
  if (key === "text") return { ...p, text: next as A11yPrefs["text"] };
  return { ...p, saturation: next as A11yPrefs["saturation"] };
}

/** The status line: what is on now. */
export function activeSummary(p: A11yPrefs): string {
  const list = TILE_ORDER.filter((k) => tileActive(p, k)).map((k) =>
    isToggle(k) ? tileLabel(k) : `${tileLabel(k)} ${tileState(p, k)}`,
  );
  return list.length ? t.active(list) : t.activeNone;
}
