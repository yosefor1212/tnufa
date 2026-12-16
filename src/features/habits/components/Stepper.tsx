"use client";

import { useId } from "react";
import { he } from "@/lib/i18n/he";

const BIG =
  "border-line bg-surface hover:border-brand-700 focus-visible:outline-brand-700 flex size-14 items-center justify-center rounded-full border text-3xl leading-none font-bold focus-visible:outline-2 disabled:opacity-40";

/** 17ז: a number with big − / + buttons (a habit's times a day or a week). Sent as a hidden field. */
export function Stepper({
  label,
  name,
  value,
  min,
  max,
  onChange,
  hint,
}: {
  label: string;
  name: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
  hint?: string;
}) {
  const id = useId();
  const h = he.habits;
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      aria-describedby={hint ? `${id}-hint` : undefined}
      className="space-y-1"
    >
      <p id={`${id}-label`} className="text-sm font-medium">
        {label}
      </p>
      <div className="flex items-center gap-4">
        <button
          type="button"
          data-icon-ok
          aria-label={h.less1(label)}
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={BIG}
        >
          <span aria-hidden="true">−</span>
        </button>
        <output aria-live="polite" className="min-w-10 text-center text-3xl font-bold">
          {value}
        </output>
        <button
          type="button"
          data-icon-ok
          aria-label={h.more1(label)}
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={BIG}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
      <input type="hidden" name={name} value={value} />
      {hint ? (
        <p id={`${id}-hint`} className="text-muted text-sm">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
