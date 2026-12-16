"use client";

import { LAST_KEY, STORAGE_KEY, validLength, type RunningFocus } from "./logic";

const EVENT = "tnufa-focus";

export function readRunningRaw(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setRunning(r: RunningFocus | null) {
  try {
    if (r) localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // private mode: the timer still runs on this page
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function onRunningChange(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener("storage", fn);
  };
}

/** 17ז: the last length chosen on this device (null when none or unreadable). */
export function readLast(): number | null {
  try {
    return validLength(localStorage.getItem(LAST_KEY));
  } catch {
    return null;
  }
}

export function saveLast(minutes: number) {
  try {
    localStorage.setItem(LAST_KEY, String(minutes));
  } catch {
    // private mode: nothing to remember
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}
