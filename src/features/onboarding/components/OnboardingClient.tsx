"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { markOnboarded } from "../actions";
import { Tour } from "./Tour";
import { WelcomeDialog } from "./WelcomeDialog";

type Mode = "welcome" | "tour" | null;

/**
 * Shows the welcome on first sign-in (until it's finished or skipped), and on demand:
 * ?welcome=1 opens the welcome, ?tour=1 starts the tour (links in settings and help).
 */
export function OnboardingClient({ firstTime }: { firstTime: boolean }) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked: Mode = params.get("welcome") ? "welcome" : params.get("tour") ? "tour" : null;
  const [mode, setMode] = useState<Mode>(asked ?? (firstTime ? "welcome" : null));
  const [seen, setSeen] = useState(!firstTime);
  const [handled, setHandled] = useState<Mode>(asked);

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
  return marker;
}
