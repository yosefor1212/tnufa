"use client";

import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

/** Big round completion toggle (44px touch target). Green when checked. */
export function CheckButton({
  checked,
  label,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { checked: boolean; label: string }) {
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
            ? "border-brand-600 bg-brand-600 text-white"
            : "hover:border-brand-600 border-slate-300 bg-white",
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
