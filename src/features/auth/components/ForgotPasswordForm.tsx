"use client";

import { he } from "@/lib/i18n/he";
import { FormErrors, FormMessage, SubmitButton, TextField, useFormAction } from "@/components/ui";
import { requestPasswordReset } from "../actions";
import { useHashError, useQueryHasError } from "./useHashError";

export function ForgotPasswordForm() {
  const { state, pending, onSubmit, ref } = useFormAction(requestPasswordReset);
  // Arrived here from a broken reset link (see auth callback).
  const queryError = useQueryHasError();
  const hashError = useHashError();
  const linkError = queryError || hashError !== null;
  if (state?.success) return <FormMessage tone="success" message={state.success} />;
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <p className="text-muted">{he.auth.forgotIntro}</p>
      <TextField
        id="email"
        type="email"
        label={he.auth.email}
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        error={state?.fieldErrors?.email}
        required
      />
      {!state && linkError ? <FormMessage message={he.auth.errors.resetLinkInvalid} /> : null}
      <SubmitButton pending={pending} className="w-full">
        {he.auth.sendResetLink}
      </SubmitButton>
    </form>
  );
}
