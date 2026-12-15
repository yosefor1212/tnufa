/**
 * Accessibility settings (9f): our own CSS classes on <html>, no overlay. Pure, shared by the
 * early script in the root layout, the menu and the server action.
 */
export type A11yPrefs = {
  /** 0 normal, 1 large, 2 larger */
  text: 0 | 1 | 2;
  contrast: boolean;
  links: boolean;
  readable: boolean;
  noMotion: boolean;
  spacing: boolean;
};

export const DEFAULT_PREFS: A11yPrefs = {
  text: 0,
  contrast: false,
  links: false,
  readable: false,
  noMotion: false,
  spacing: false,
};

export const TOGGLES = ["contrast", "links", "readable", "noMotion", "spacing"] as const;
export type A11yToggle = (typeof TOGGLES)[number];

/** The class each setting puts on <html> (styles in globals.css). */
export const A11Y_CLASS: Record<A11yToggle, string> = {
  contrast: "a11y-contrast",
  links: "a11y-links",
  readable: "a11y-readable",
  noMotion: "a11y-no-motion",
  spacing: "a11y-spacing",
};
export const TEXT_CLASS = ["", "a11y-text-1", "a11y-text-2"] as const;
export const STORAGE_KEY = "tnufa-a11y";

/** Reads settings from anything (local storage, the database); unknown keys dropped. */
export function parsePrefs(raw: unknown): A11yPrefs | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const text = r.text === 1 || r.text === 2 ? r.text : 0;
  const out: A11yPrefs = { ...DEFAULT_PREFS, text };
  for (const key of TOGGLES) out[key] = r[key] === true;
  return out;
}

export function isDefault(p: A11yPrefs): boolean {
  return p.text === 0 && TOGGLES.every((k) => !p[k]);
}

export function classesFor(p: A11yPrefs): string[] {
  return [TEXT_CLASS[p.text], ...TOGGLES.filter((k) => p[k]).map((k) => A11Y_CLASS[k])].filter(
    Boolean,
  );
}

/** Every class the menu may set (to remove before applying). */
export const ALL_CLASSES = [...TEXT_CLASS.filter(Boolean), ...Object.values(A11Y_CLASS)];

/**
 * Runs in <head> before the page paints, so a saved setting never flashes off.
 * Built from the same maps as the menu.
 */
export const EARLY_SCRIPT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)})||"null");if(p){var c=document.documentElement.classList,t=${JSON.stringify(
  TEXT_CLASS,
)}[p.text===1||p.text===2?p.text:0];if(t)c.add(t);var m=${JSON.stringify(
  A11Y_CLASS,
)};for(var k in m)if(p[k]===true)c.add(m[k]);}}catch(e){}`;
