"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "./Button";

/** Copies a link (invitation, calendar), with a fallback message when the clipboard is blocked. */
export function CopyLinkButton({ link, label }: { link: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        {label ?? he.members.copyLink}
      </Button>
      <span role="status" className="text-sm">
        {state === "copied" ? he.members.copied : null}
        {state === "failed" ? (
          <>
            {he.members.copyFailed}{" "}
            <bdi dir="ltr" className="break-all select-all">
              {link}
            </bdi>
          </>
        ) : null}
      </span>
    </span>
  );
}
