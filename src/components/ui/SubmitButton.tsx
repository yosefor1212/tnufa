"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "./Button";

/**
 * Submit button that disables itself while its form is being sent.
 * Forms using `useFormAction` pass `pending` (useFormStatus only sees `action=` forms).
 */
export function SubmitButton({
  children,
  pendingText = he.common.saving,
  pending: pendingProp,
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string; pending?: boolean }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}
