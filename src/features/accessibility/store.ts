"use client";

import {
  ALL_CLASSES,
  DARK_QUERY,
  DEFAULT_PREFS,
  STORAGE_KEY,
  classesFor,
  parsePrefs,
  type A11yPrefs,
} from "./prefs";

/** Saves to the profile, set only while signed in (by A11ySync). */
let remoteSave: ((p: A11yPrefs) => Promise<unknown>) | null = null;
const EVENT = "tnufa-a11y";

export function readLocal(): A11yPrefs | null {
  try {
    return parsePrefs(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"));
  } catch {
    return null;
  }
}

export function applyPrefs(p: A11yPrefs) {
  const list = document.documentElement.classList;
  list.remove(...ALL_CLASSES);
  const add = classesFor(p, window.matchMedia(DARK_QUERY).matches);
  if (add.length) list.add(...add);
}

/** Applies, keeps on the device, and (when signed in) saves in the profile. */
export function setPrefs(p: A11yPrefs, { remote = true }: { remote?: boolean } = {}) {
  applyPrefs(p);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // private mode: applied for this visit only
  }
  window.dispatchEvent(new CustomEvent(EVENT));
  if (remote && remoteSave) void remoteSave(p);
}

export function onPrefsChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}

export function setRemoteSave(fn: typeof remoteSave) {
  remoteSave = fn;
}

/** "Auto" colors follow the system when it switches between light and dark. */
export function followSystemTheme() {
  const media = window.matchMedia(DARK_QUERY);
  const reapply = () => applyPrefs(readLocal() ?? DEFAULT_PREFS);
  media.addEventListener("change", reapply);
  return () => media.removeEventListener("change", reapply);
}
