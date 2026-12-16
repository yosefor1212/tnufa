"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, cn } from "@/components/ui";
import { ACCESSIBILITY_COORDINATOR } from "@/lib/accessibility-config";
import { DEFAULT_PREFS, type A11yPrefs } from "../prefs";
import { TILE_ORDER, activeSummary, pressTile } from "../tiles";
import { A11yTile } from "./A11yTile";

const t = he.a11yMenu;

/**
 * 17ד: the menu as a side panel, not a modal: the page stays visible, so every change shows
 * at once. Non-modal dialog; Esc and the close button close it (focus goes back to the
 * opener, in AccessibilityMenu).
 */
export function AccessibilityPanel({
  prefs,
  onChange,
  onClose,
}: {
  prefs: A11yPrefs;
  onChange: (p: A11yPrefs) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const startY = useRef<number | null>(null);
  const [drag, setDrag] = useState(0);
  useEffect(() => closeRef.current?.focus(), []);
  const big = prefs.bigMenu;
  const link = "text-brand-800 inline-flex min-h-11 items-center underline";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="a11y-panel-title"
      aria-describedby="a11y-panel-intro"
      data-a11y-panel
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className={cn(
        "border-line fixed z-50 flex w-full flex-col bg-white shadow-2xl print:hidden",
        // mobile: a bottom sheet over the bottom bar; desktop: a side panel on the left
        "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-3xl border-t pb-[env(safe-area-inset-bottom)]",
        "md:inset-x-auto md:inset-y-0 md:left-0 md:max-h-none md:rounded-none md:border-e md:border-t-0 md:pb-0",
        big ? "md:max-w-[34rem]" : "md:max-w-[27rem]",
        "motion-safe:transition-transform",
      )}
      style={drag > 0 ? { transform: `translateY(${drag}px)` } : undefined}
    >
      <div
        aria-hidden="true"
        className="flex h-6 touch-none items-center justify-center md:hidden"
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return;
          startY.current = e.clientY;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {}
        }}
        onPointerMove={(e) => {
          if (startY.current !== null) setDrag(Math.max(0, e.clientY - startY.current));
        }}
        onPointerUp={() => {
          startY.current = null;
          if (drag > 80) onClose();
          setDrag(0);
        }}
        onPointerCancel={() => {
          startY.current = null;
          setDrag(0);
        }}
      >
        <span className="bg-line h-1.5 w-12 rounded-full" />
      </div>
      <div className="border-line flex items-center justify-between gap-3 border-b px-4 py-3">
        <div>
          <h2 id="a11y-panel-title" className={cn("font-bold", big ? "text-2xl" : "text-xl")}>
            {t.title}
          </h2>
          <p className="text-muted hidden text-sm md:block">{t.shortcut}</p>
        </div>
        <button
          ref={closeRef}
          type="button"
          aria-label={t.close}
          onClick={onClose}
          className="border-line hover:bg-surface focus-visible:outline-brand-700 flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full border px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <span aria-hidden="true" className="text-xl leading-none">
            ×
          </span>
          {t.closeShort}
        </button>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <p id="a11y-panel-intro" className={cn("text-muted", big ? "text-base" : "text-sm")}>
          {t.intro}
        </p>
        <label className={cn("flex min-h-11 items-center gap-3 font-medium", big && "text-lg")}>
          <input
            type="checkbox"
            checked={prefs.bigMenu}
            onChange={(e) => onChange({ ...prefs, bigMenu: e.target.checked })}
            className="accent-brand-700 size-5"
          />
          {t.bigMenu}
        </label>
        <ul
          aria-label={t.tilesLabel}
          className={cn("grid gap-2", big ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}
        >
          {TILE_ORDER.map((key) => (
            <li key={key}>
              <A11yTile
                name={key}
                prefs={prefs}
                big={big}
                onPress={() => onChange(pressTile(prefs, key))}
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="border-line space-y-2 border-t px-4 py-3">
        <p role="status" className={cn("text-ink", big ? "text-base" : "text-sm")}>
          {activeSummary(prefs)}
        </p>
        <Button
          variant="secondary"
          className="w-full"
          onClick={() => onChange({ ...DEFAULT_PREFS, bigMenu: prefs.bigMenu })}
        >
          {t.reset}
        </Button>
        <ul className="flex flex-wrap justify-center gap-x-5">
          <li>
            <Link href="/legal/accessibility" className={link}>
              {t.statement}
            </Link>
          </li>
          <li>
            <a
              href={`mailto:${he.legal.contactEmail}?subject=${encodeURIComponent(t.contactSubject)}`}
              className={link}
            >
              {t.contact}
            </a>
          </li>
          <li>
            <a href={`tel:${ACCESSIBILITY_COORDINATOR.phoneIntl}`} className={link}>
              {t.phone(ACCESSIBILITY_COORDINATOR.phone)}
            </a>
          </li>
        </ul>
      </div>
    </div>
  );
}
