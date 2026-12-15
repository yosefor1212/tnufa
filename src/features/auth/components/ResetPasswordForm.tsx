"use client";

import { he } from "@/lib/i18n/he";
import { FormErrors, SubmitButton, TextField, useFormAction } from "@/components/ui";
import { updatePassword } from "../actions";

export function ResetPasswordForm() {
  const { state, pending, onSubmit, ref } = useFormAction(updatePassword);
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <TextField
        id="password"
        type="password"
        label={he.auth.newPassword}
        hint={he.auth.passwordHint}
        autoComplete="new-password"
        dir="ltr"
        minLength={8}
        error={state?.fieldErrors?.password}
        required
      />
      <SubmitButton pending={pending} className="w-full">
        {he.auth.resetButton}
      </SubmitButton>
    </form>
  );
}
