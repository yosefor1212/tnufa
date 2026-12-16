"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, cn } from "@/components/ui";
import { OPEN_A11Y_EVENT } from "@/lib/events";
import { DEFAULT_PREFS, THEMES, TOGGLES, type A11yPrefs } from "../prefs";
import { followSystemTheme, onPrefsChange, readLocal, setPrefs } from "../store";

const t = he.a11yMenu;

/** The familiar accessibility symbol: a person in a circle. */
function AccessibilityIcon() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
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
 * The accessibility button (9f) on every page: round, 44px, bottom-left; on mobile it sits
 * above the bottom bar (globals.css: .a11y-fab). Opens a panel of our own settings.
 */
export function AccessibilityMenu() {
  const [open, setOpen] = useState(false);
  const [prefs, setState] = useState<A11yPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    const sync = () => setState(readLocal() ?? DEFAULT_PREFS);
    sync();
    const stopFollowing = followSystemTheme();
    const stopListening = onPrefsChange(sync);
    const openMenu = () => setOpen(true);
    window.addEventListener(OPEN_A11Y_EVENT, openMenu);
    return () => {
      stopFollowing();
      stopListening();
      window.removeEventListener(OPEN_A11Y_EVENT, openMenu);
    };
  }, []);

  const update = (next: A11yPrefs) => {
    setState(next);
    setPrefs(next);
  };
  const pill =
    "min-h-11 flex-1 rounded-xl border px-3 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700";

  return (
    <>
      <button
        type="button"
        aria-label={t.open}
        aria-haspopup="dialog"
        data-icon-ok="1"
        onClick={() => setOpen(true)}
        className="a11y-fab bg-brand-900 hover:bg-brand-800 fixed left-3 z-30 flex size-11 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-white print:hidden"
      >
        <AccessibilityIcon />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title={t.title} closeLabel={t.close}>
        <div className="space-y-5">
          <p className="text-muted text-sm">{t.intro}</p>
          <div role="group" aria-label={t.textSize}>
            <p className="mb-2 font-semibold" aria-hidden="true">
              {t.textSize}
            </p>
            <div className="flex gap-2">
              {t.sizes.map((label, i) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={prefs.text === i}
                  onClick={() => update({ ...prefs, text: i as A11yPrefs["text"] })}
                  className={cn(
                    pill,
                    prefs.text === i
                      ? "border-brand-900 bg-brand-900 text-white"
                      : "border-line text-ink bg-white",
                  )}
                  style={{ fontSize: `${1 + i * 0.15}rem` }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div role="group" aria-label={t.theme}>
            <p className="mb-2 font-semibold" aria-hidden="true">
              {t.theme}
            </p>
            <div className="flex gap-2">
              {THEMES.map((theme) => (
                <button
                  key={theme}
                  type="button"
                  aria-pressed={prefs.theme === theme}
                  onClick={() => update({ ...prefs, theme })}
                  className={cn(
                    pill,
                    prefs.theme === theme
                      ? "border-brand-900 bg-brand-900 text-white"
                      : "border-line text-ink bg-white",
                  )}
                >
                  {t.themes[theme]}
                </button>
              ))}
            </div>
          </div>
          <ul className="space-y-2">
            {TOGGLES.map((key) => (
              <li key={key}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs[key]}
                  onClick={() => update({ ...prefs, [key]: !prefs[key] })}
                  className="border-line hover:bg-surface focus-visible:outline-brand-700 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <span className="font-medium">{t[key]}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "relative h-6 w-11 shrink-0 rounded-full border-2 transition-colors",
                      prefs[key] ? "border-brand-900 bg-brand-900" : "border-muted bg-white",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-4 rounded-full transition-[inset-inline-start]",
                        prefs[key] ? "bg-lime start-5" : "bg-muted start-0.5",
                      )}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Button variant="secondary" className="w-full" onClick={() => update(DEFAULT_PREFS)}>
            {t.reset}
          </Button>
          <ul className="flex flex-wrap justify-center gap-x-5">
            <li>
              <Link
                href="/legal/accessibility"
                className="text-brand-800 inline-flex min-h-11 items-center underline"
                onClick={() => setOpen(false)}
              >
                {t.statement}
              </Link>
            </li>
            <li>
              <a
                href={`mailto:${he.legal.contactEmail}?subject=${encodeURIComponent(t.contactSubject)}`}
                className="text-brand-800 inline-flex min-h-11 items-center underline"
              >
                {t.contact}
              </a>
            </li>
          </ul>
        </div>
      </Dialog>
    </>
  );
}
