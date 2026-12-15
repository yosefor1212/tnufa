/**
 * Accessibility settings (9f, menu redone in 17ד): our own CSS classes on <html>, no overlay.
 * Pure, shared by the early script in the root layout, the menu and the server action.
 */
export type A11yPrefs = {
  /** 0 normal, 1 125%, 2 150%, 3 200% */
  text: 0 | 1 | 2 | 3;
  /** 12ד: colors. "auto" follows the system. */
  theme: Theme;
  /** 0 normal, 1 reduced, 2 grayscale */
  saturation: 0 | 1 | 2;
  contrast: boolean;
  links: boolean;
  readable: boolean;
  /** letter and word spacing */
  spacing: boolean;
  lineHeight: boolean;
  noMotion: boolean;
  hideImages: boolean;
  bigCursor: boolean;
  readingBar: boolean;
  focus: boolean;
  align: boolean;
  /** Bigger tiles and text in the menu itself (no class on the page). */
  bigMenu: boolean;
};

export type Theme = "auto" | "light" | "dark";
export const THEMES: readonly Theme[] = ["auto", "light", "dark"];
export const DARK_CLASS = "theme-dark";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/** On/off settings that put a class on the page, in the menu's order. */
export const TOGGLES = [
  "contrast",
  "links",
  "readable",
  "spacing",
  "lineHeight",
  "noMotion",
  "hideImages",
  "bigCursor",
  "readingBar",
  "focus",
  "align",
] as const;
export type A11yToggle = (typeof TOGGLES)[number];

export const DEFAULT_PREFS: A11yPrefs = {
  text: 0,
  theme: "auto",
  saturation: 0,
  contrast: false,
  links: false,
  readable: false,
  spacing: false,
  lineHeight: false,
  noMotion: false,
  hideImages: false,
  bigCursor: false,
  readingBar: false,
  focus: false,
  align: false,
  bigMenu: false,
};

/** The class each setting puts on <html> (styles in globals.css). */
export const A11Y_CLASS: Record<A11yToggle, string> = {
  contrast: "a11y-contrast",
  links: "a11y-links",
  readable: "a11y-readable",
  spacing: "a11y-spacing",
  lineHeight: "a11y-line-height",
  noMotion: "a11y-no-motion",
  hideImages: "a11y-hide-images",
  bigCursor: "a11y-big-cursor",
  readingBar: "a11y-reading-bar",
  focus: "a11y-focus",
  align: "a11y-align",
};
export const TEXT_CLASS = ["", "a11y-text-1", "a11y-text-2", "a11y-text-3"] as const;
export const SATURATION_CLASS = ["", "a11y-sat-low", "a11y-sat-gray"] as const;
export const STORAGE_KEY = "tnufa-a11y";

const level = <N extends number>(v: unknown, max: N): number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : 0;

/** Reads settings from anything (local storage, the database); unknown keys dropped. */
export function parsePrefs(raw: unknown): A11yPrefs | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const out: A11yPrefs = {
    ...DEFAULT_PREFS,
    text: level(r.text, 3) as A11yPrefs["text"],
    saturation: level(r.saturation, 2) as A11yPrefs["saturation"],
    theme: THEMES.find((t) => t === r.theme) ?? "auto",
    bigMenu: r.bigMenu === true,
  };
  for (const key of TOGGLES) out[key] = r[key] === true;
  return out;
}

/** Nothing changed on the page (the menu's own size does not count). */
export function isDefault(p: A11yPrefs): boolean {
  return p.text === 0 && p.theme === "auto" && p.saturation === 0 && TOGGLES.every((k) => !p[k]);
}

/** Dark colors: chosen, or "auto" on a system set to dark. */
export function isDark(p: A11yPrefs, systemDark: boolean): boolean {
  return p.theme === "dark" || (p.theme === "auto" && systemDark);
}

export function classesFor(p: A11yPrefs, systemDark = false): string[] {
  return [
    TEXT_CLASS[p.text],
    SATURATION_CLASS[p.saturation],
    ...TOGGLES.filter((k) => p[k]).map((k) => A11Y_CLASS[k]),
    isDark(p, systemDark) ? DARK_CLASS : "",
  ].filter(Boolean);
}

/** Every class the menu may set (to remove before applying). */
export const ALL_CLASSES = [
  ...TEXT_CLASS.filter(Boolean),
  ...SATURATION_CLASS.filter(Boolean),
  ...Object.values(A11Y_CLASS),
  DARK_CLASS,
];

/**
 * Runs in <head> before the page paints, so a saved setting never flashes off.
 * Built from the same maps as the menu.
 */
export const EARLY_SCRIPT = `try{var c=document.documentElement.classList,p=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"null")||{};var L=function(a,v){var x=a[v];if(typeof v==="number"&&x)c.add(x)};L(${JSON.stringify(
  TEXT_CLASS,
)},p.text);L(${JSON.stringify(SATURATION_CLASS)},p.saturation);var m=${JSON.stringify(
  A11Y_CLASS,
)};for(var k in m)if(p[k]===true)c.add(m[k]);if(p.theme==="dark"||(p.theme!=="light"&&matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches))c.add(${JSON.stringify(DARK_CLASS)});}catch(e){}`;
