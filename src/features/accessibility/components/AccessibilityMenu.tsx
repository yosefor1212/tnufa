"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { OPEN_A11Y_EVENT } from "@/lib/events";
import { DEFAULT_PREFS, type A11yPrefs } from "../prefs";
import { followSystemTheme, onPrefsChange, readLocal, setPrefs } from "../store";
import { AccessibilityPanel } from "./AccessibilityPanel";
import { ReadingBar } from "./ReadingBar";

const t = he.a11yMenu;

/** The familiar accessibility symbol: a person in a circle. */
function AccessibilityIcon() {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="6.6" r="1.6" fill="currentColor" />
      <path
        d="M6.8 9.3 12 10.4l5.2-1.1M12 10.4v3.6m0 0-2.6 4.6M12 14l2.6 4.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The accessibility button (9f, 17ד) on every page: round, 48px, bottom-left; on mobile above
 * the bottom bar (globals.css: .a11y-fab). Opens the side panel; Alt+A opens and closes it
 * from anywhere. Closing returns focus to whatever opened it.
 */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setState] = useState<A11yPrefs>(DEFAULT_PREFS);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const sync = () => setState(readLocal() ?? DEFAULT_PREFS);
    sync();
    const stopFollowing = followSystemTheme();
    const stopListening = onPrefsChange(sync);
    return () => {
      stopFollowing();
      stopListening();
    };
  }, []);

  const show = useCallback(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    const back = opener.current;
    opener.current = null;
    requestAnimationFrame(() => back?.isConnected && back.focus());
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // e.code: the physical key, so it works on a Hebrew layout too
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") {
        e.preventDefault();
        if (open) hide();
        else show();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, show, hide]);

  // "נגישות" in the mobile "עוד" sheet opens the same panel
  useEffect(() => {
    window.addEventListener(OPEN_A11Y_EVENT, show);
    return () => window.removeEventListener(OPEN_A11Y_EVENT, show);
  }, [show]);

  const update = (next: A11yPrefs) => {
    setState(next);
    setPrefs(next);
  };

  return (
    <>
      <button
        type="button"
        aria-label={t.open}
        aria-expanded={open}
        aria-keyshortcuts="Alt+A"
        data-icon-ok="a familiar symbol, also in the more sheet"
        onClick={() => (open ? hide() : show())}
        className="a11y-fab bg-brand-900 hover:bg-brand-800 focus-visible:outline-brand-700 fixed left-2 z-30 flex size-11 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white focus-visible:outline-3 focus-visible:outline-offset-2 md:left-3 md:size-12 print:hidden"
      >
        <AccessibilityIcon />
      </button>
      {open ? <AccessibilityPanel prefs={prefs} onChange={update} onClose={hide} /> : null}
      {prefs.readingBar ? <ReadingBar /> : null}
    </>
  );
}
