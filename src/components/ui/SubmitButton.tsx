"use client";

import { useFormStatus } from "react-dom";
import type { ComponentProps } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "./Button";

/** Submit button that disables itself while its form is being sent. */
export function SubmitButton({
  children,
  pendingText = he.common.saving,
  ...props
}: ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending || props.disabled} aria-busy={pending} {...props}>
      {pending ? pendingText : children}
    </Button>
  );
}
