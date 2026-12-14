"use client";

import Link from "next/link";
import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, TextField } from "@/components/ui";
import { signIn } from "../actions";

export function LoginForm({ next, initialError }: { next?: string; initialError?: string }) {
  const [state, action] = useActionState(signIn, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <TextField
        id="email"
        type="email"
        label={he.auth.email}
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        required
      />
      <TextField
        id="password"
        type="password"
        label={he.auth.password}
        autoComplete="current-password"
        dir="ltr"
        required
      />
      <div className="text-sm">
        <Link href="/forgot-password" className="text-brand-700 underline-offset-2 hover:underline">
          {he.auth.forgotPassword}
        </Link>
      </div>
      <FormMessage message={state?.error ?? initialError} />
      <SubmitButton className="w-full" pendingText={he.common.loading}>
        {he.auth.loginButton}
      </SubmitButton>
    </form>
  );
}
