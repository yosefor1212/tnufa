"use client";

import Link from "next/link";
import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, TextField } from "@/components/ui";
import { signUp } from "../actions";

export function SignupForm({ next, email }: { next?: string; email?: string }) {
  const [state, action] = useActionState(signUp, undefined);
  if (state?.success) return <FormMessage tone="success" message={state.success} />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <TextField
        id="displayName"
        label={he.auth.displayName}
        autoComplete="name"
        required
        maxLength={80}
      />
      <TextField
        id="email"
        type="email"
        label={he.auth.email}
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        defaultValue={email}
        required
      />
      <TextField
        id="password"
        type="password"
        label={he.auth.password}
        hint={he.auth.passwordHint}
        autoComplete="new-password"
        dir="ltr"
        minLength={8}
        required
      />
      <FormMessage message={state?.error} />
      <SubmitButton className="w-full" pendingText={he.common.loading}>
        {he.auth.signupButton}
      </SubmitButton>
      <p className="text-muted text-center text-sm">
        {he.auth.agreePrefix}
        <Link href="/legal/terms" className="underline">
          {he.auth.terms}
        </Link>
        {he.auth.and}
        <Link href="/legal/privacy" className="underline">
          {he.auth.privacy}
        </Link>
      </p>
    </form>
  );
}
