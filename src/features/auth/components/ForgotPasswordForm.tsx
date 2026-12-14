"use client";

import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, TextField } from "@/components/ui";
import { requestPasswordReset } from "../actions";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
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
      <FormMessage message={state?.error} />
      <SubmitButton className="w-full">{he.auth.sendResetLink}</SubmitButton>
    </form>
  );
}
