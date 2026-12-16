"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { OPEN_SCREEN_TOUR_EVENT } from "@/lib/events";
import { he } from "@/lib/i18n/he";
import { screenOf } from "@/lib/screen-tours";
import { cn } from "./cn";

function Inner({ className, onDark }: { className?: string; onDark?: boolean }) {
  const screen = screenOf(usePathname());
  if (!screen) return null;
  return (
    <button
      type="button"
      data-testid="screen-tour-button"
      onClick={() => window.dispatchEvent(new CustomEvent(OPEN_SCREEN_TOUR_EVENT))}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-3 text-sm font-semibold print:hidden",
        onDark
          ? "border-white/80 text-white hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-white"
          : "border-line text-ink hover:border-brand-700 hover:text-brand-800 bg-white",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-6 items-center justify-center rounded-full text-sm font-bold",
          onDark ? "text-brand-900 bg-white" : "bg-brand-700 text-white",
        )}
      >
        ?
      </span>
      {he.tours.button}
    </button>
  );
}

/**
 * 17ז: "איך זה עובד?" in every screen's header (also on a phone): starts that screen's short tour.
 * Shows nothing on a screen without one.
 */
export function ScreenTourButton({
  className,
  onDark = false,
}: {
  className?: string;
  /** On a dark (hero) header: white outline, like the header's links. */
  onDark?: boolean;
}) {
  return (
    <Suspense fallback={null}>
      <Inner className={className} onDark={onDark} />
    </Suspense>
  );
}
