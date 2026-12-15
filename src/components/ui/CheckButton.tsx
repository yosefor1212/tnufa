"use client";

import type { ButtonHTMLAttributes } from "react";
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
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  checked: boolean;
  label: string;
  tone?: CheckTone | null;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50",
        "focus-visible:outline-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2",
        className,
      )}
      {...props}
    >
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
