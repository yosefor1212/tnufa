"use client";

import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, TextField } from "@/components/ui";
import { requestPasswordReset } from "../actions";
import { useHashError, useQueryHasError } from "./useHashError";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  // Arrived here from a broken reset link (see auth callback).
  const queryError = useQueryHasError();
  const hashError = useHashError();
  const linkError = queryError || hashError !== null;
  if (state?.success) return <FormMessage tone="success" message={state.success} />;
  return (
    <form action={action} className="space-y-4">
      <p className="text-muted">{he.auth.forgotIntro}</p>
      <TextField
        id="email"
        type="email"
        label={he.auth.email}
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        required
      />
      <FormMessage message={state?.error ?? (linkError ? he.auth.errors.resetLinkInvalid : null)} />
      <SubmitButton className="w-full">{he.auth.sendResetLink}</SubmitButton>
    </form>
  );
}
