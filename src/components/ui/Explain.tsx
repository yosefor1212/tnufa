"use client";

import { useEffect, useId, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "./cn";
import { ScreenTourButton } from "./ScreenTourButton";

/**
 * 17ז: a small "?" next to a concept ("שלב", "בהמתנה", "הצעד הבא"...). A click (or Enter) opens a
 * line or two of explanation right under it; a second click, Esc or a click elsewhere closes it.
 * The touch target is 44px; the visible circle is small so it sits inside a heading.
 */
export function Explain({
  term,
  className,
  onDark = false,
  tour = false,
}: {
  term: keyof typeof he.explain.terms;
  /** In a page header: also offers the screen's short tour. */
  tour?: boolean;
  className?: string;
  /** On a dark (hero) card: a white circle. */
  onDark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  const { name, text } = he.explain.terms[term];

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <span ref={box} className={cn("relative inline-flex align-middle", className)}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-label={he.explain.label(name)}
        data-icon-ok="a question mark: a familiar symbol"
        onClick={() => setOpen((o) => !o)}
        className="group focus-visible:outline-brand-700 inline-flex size-11 items-center justify-center rounded-full focus-visible:outline-2"
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-6 items-center justify-center rounded-full border text-sm font-bold",
            onDark
              ? "border-white text-white group-hover:bg-white/15"
              : "border-brand-700 text-ink group-hover:bg-wash",
          )}
        >
          ?
        </span>
      </button>
      <span
        id={id}
        role="note"
        hidden={!open}
        className="border-line text-ink absolute [inset-inline-start:-0.5rem] top-full z-40 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-2xl border bg-white p-3 text-start text-sm font-normal shadow-lg"
      >
        <span className="block font-semibold">{name}</span>
        {text}
        {tour ? (
          <span className="mt-2 block" onClickCapture={() => setOpen(false)}>
            <ScreenTourButton inPopover />
          </span>
        ) : null}
      </span>
    </span>
  );
}
