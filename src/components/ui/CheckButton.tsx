"use client";

import { useState, type ButtonHTMLAttributes, type MouseEvent } from "react";
import { cn } from "./cn";

export type CheckTone = "red" | "amber" | "green";

/** Ring color around an open circle (3:1 against white). */
const TONE: Record<CheckTone, string> = {
  red: "border-red-600 hover:border-red-700",
  amber: "border-amber-600 hover:border-amber-700",
  green: "border-green-600 hover:border-green-700",
};

/**
 * Big round completion toggle (44px touch target). Green when checked.
 * `tone` colors the open circle's ring (e.g. by urgency). The color never carries meaning alone.
 */
export function CheckButton({
  checked,
  label,
  tone,
  className,
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  checked: boolean;
  label: string;
  tone?: CheckTone | null;
}) {
  // A small celebration when a task is completed (not when undone). Decoration only:
  // hidden from screen readers, and none at all with "reduce motion".
  const [burst, setBurst] = useState(0);
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    if (!checked) setBurst((n) => n + 1);
    onClick?.(e);
  };
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={cn(
        "relative flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50",
        "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
      {...props}
      onClick={click}
    >
      {burst && checked ? <Burst key={burst} /> : null}
      <span
        className={cn(
          "flex size-7 items-center justify-center rounded-full border-2 transition-colors",
          checked
            ? "border-brand-700 bg-brand-700 text-white"
            : cn("bg-white", tone ? TONE[tone] : "hover:border-brand-600 border-slate-500"),
        )}
      >
        {checked ? (
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            aria-hidden="true"
          >
            <path d="m5 12 5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : null}
      </span>
    </button>
  );
}

const PIECES = ["#a3e635", "#16a34a", "#0f3d2e", "#a3e635", "#16a34a", "#5b4fcf"];

function Burst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {PIECES.map((color, i) => (
        <span
          key={i}
          className="tnufa-burst absolute top-1/2 left-1/2 size-1.5 rounded-full"
          style={{ background: color, ["--angle" as string]: `${i * 60}deg` }}
        />
      ))}
    </span>
  );
}
