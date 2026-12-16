"use client";

import { OPEN_A11Y_EVENT } from "@/lib/events";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";

/** Opens the accessibility menu (the same one as the floating button). */
export function OpenA11yButton() {
  return (
    <Button onClick={() => window.dispatchEvent(new CustomEvent(OPEN_A11Y_EVENT))}>
      {he.settings.a11yOpen}
    </Button>
  );
}
