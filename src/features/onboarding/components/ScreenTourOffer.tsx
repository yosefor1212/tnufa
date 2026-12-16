"use client";

import { useEffect } from "react";
import { he } from "@/lib/i18n/he";
import type { Screen } from "@/lib/screen-tours";
import { Button } from "@/components/ui";

/**
 * 17ז: the first visit to a screen offers its short tour, once (per device). A small card above
 * the bottom bar; it doesn't take the focus or block the screen. Esc or "לא עכשיו" closes it.
 */
export function ScreenTourOffer({
  screen,
  onStart,
  onSkip,
}: {
  screen: Screen;
  onStart: () => void;
  onSkip: () => void;
}) {
  const t = he.tours;
  const tour = t.screens[screen];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onSkip();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSkip]);

  return (
    <section
      aria-label={t.offerLabel}
      data-testid="screen-tour-offer"
      className="border-line fixed inset-x-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-2xl border bg-white p-4 shadow-xl md:inset-x-auto md:end-6 md:bottom-6 print:hidden"
    >
      <h2 className="font-bold">{t.offerTitle(tour.name)}</h2>
      <p className="text-muted mt-1 text-sm">{t.offerBody(tour.steps.length)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={onStart}>{t.offerStart}</Button>
        <Button variant="ghost" onClick={onSkip}>
          {t.offerSkip}
        </Button>
      </div>
    </section>
  );
}
