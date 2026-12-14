"use client";

import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, TextField } from "@/components/ui";
import { updatePassword } from "../actions";

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, undefined);
  return (
    <form action={action} className="space-y-4">
      <TextField
        id="password"
        type="password"
        label={he.auth.newPassword}
        hint={he.auth.passwordHint}
        autoComplete="new-password"
        dir="ltr"
        minLength={8}
        required
      />
      <FormMessage message={state?.error} />
      <SubmitButton className="w-full">{he.auth.resetButton}</SubmitButton>
    </form>
  );
}
