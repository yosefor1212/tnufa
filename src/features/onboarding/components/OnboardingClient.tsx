"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { OPEN_SCREEN_TOUR_EVENT } from "@/lib/events";
import { he } from "@/lib/i18n/he";
import { isSeen, markSeen, screenOf, screenSteps, type Screen } from "@/lib/screen-tours";
import { markOnboarded } from "../actions";
import { ScreenTourOffer } from "./ScreenTourOffer";
import { Tour } from "./Tour";
import { WelcomeDialog } from "./WelcomeDialog";

type Mode = "welcome" | "tour" | "screen" | null;

/**
 * Shows the welcome on first sign-in (until it's finished or skipped), and on demand:
 * ?welcome=1 opens the welcome, ?tour=1 starts the tour (links in settings and help).
 * 17ז: "איך זה עובד?" starts the current screen's tour; the first visit to a screen offers it once.
 */
export function OnboardingClient({ firstTime }: { firstTime: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked: Mode = params.get("welcome") ? "welcome" : params.get("tour") ? "tour" : null;
  const [mode, setMode] = useState<Mode>(asked ?? (firstTime ? "welcome" : null));
  const [seen, setSeen] = useState(!firstTime);
  const [handled, setHandled] = useState<Mode>(asked);
  const [offer, setOffer] = useState<Screen | null>(null);
  const screen = screenOf(pathname);

  // A link asked for the welcome or the tour (also while already on the page): open it…
  if (asked !== handled) {
    setHandled(asked);
    if (asked) setMode(asked);
  }

  // …and drop the parameter from the address, so a reload doesn't open it again.
  useEffect(() => {
    if (!asked) return;
    const rest = new URLSearchParams(params);
    rest.delete("welcome");
    rest.delete("tour");
    router.replace(rest.size ? `${pathname}?${rest}` : pathname, { scroll: false });
  }, [asked, params, pathname, router]);

  // "איך זה עובד?" in the screen's header.
  useEffect(() => {
    const open = () => {
      setOffer(null);
      setMode("screen");
    };
    window.addEventListener(OPEN_SCREEN_TOUR_EVENT, open);
    return () => window.removeEventListener(OPEN_SCREEN_TOUR_EVENT, open);
  }, []);

  // The first visit to a screen (on this device) offers its tour, a moment after it shows.
  useEffect(() => {
    if (!screen || mode || !seen || isSeen(screen)) return;
    const id = window.setTimeout(() => setOffer(screen), 800);
    return () => {
      window.clearTimeout(id);
      setOffer(null);
    };
  }, [screen, mode, seen]);

  const closeOffer = useCallback(() => {
    if (offer) markSeen(offer);
    setOffer(null);
  }, [offer]);

  const remember = () => {
    if (seen) return;
    setSeen(true);
    void markOnboarded();
  };

  // A hidden marker with the current state (lets automated tests wait for it).
  const marker = <span hidden data-onboarding={mode ?? "none"} />;

  if (mode === "welcome") {
    return (
      <>
        {marker}
        <WelcomeDialog
          onStart={() => {
            remember();
            setMode("tour");
          }}
          onClose={() => {
            remember();
            setMode((m) => (m === "welcome" ? null : m));
          }}
        />
      </>
    );
  }
  if (mode === "tour") {
    return (
      <>
        {marker}
        <Tour onClose={() => setMode(null)} />
      </>
    );
  }
  if (mode === "screen" && screen) {
    return (
      <>
        {marker}
        <Tour
          key={screen}
          steps={screenSteps(screen)}
          label={he.tours.screens[screen].name}
          onClose={() => {
            markSeen(screen);
            setMode(null);
          }}
        />
      </>
    );
  }
  return (
    <>
      {marker}
      {offer && offer === screen ? (
        <ScreenTourOffer
          screen={offer}
          onSkip={closeOffer}
          onStart={() => {
            markSeen(offer);
            setOffer(null);
            setMode("screen");
          }}
        />
      ) : null}
    </>
  );
}
