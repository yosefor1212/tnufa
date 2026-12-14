"use client";

import Link from "next/link";
import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, SubmitButton, TextField } from "@/components/ui";
import { resendConfirmation, signIn } from "../actions";
import { useHashError } from "./useHashError";

type Props = {
  next?: string;
  initialError?: string;
  initialNotice?: string;
  /** The page was reached from a broken/expired email link: offer a new confirmation email. */
  offerResend?: boolean;
};

export function LoginForm({ next, initialError, initialNotice, offerResend }: Props) {
  const [state, action] = useActionState(signIn, undefined);
  const [resendState, resendAction, resending] = useActionState(resendConfirmation, undefined);
  const hashError = useHashError();
  const error = state?.error ?? hashError ?? initialError;
  const showResend = state ? Boolean(state.needsConfirmation) : Boolean(offerResend || hashError);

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
      {!state && !hashError ? <FormMessage tone="success" message={initialNotice} /> : null}
      <FormMessage message={error} />
      {showResend ? (
        <div className="space-y-2">
          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            formAction={resendAction}
            formNoValidate
            disabled={resending}
          >
            {resending ? he.common.loading : he.auth.resendConfirmation}
          </Button>
          <FormMessage message={resendState?.error} />
          <FormMessage tone="success" message={resendState?.success} />
        </div>
      ) : null}
      <SubmitButton className="w-full" pendingText={he.common.loading}>
        {he.auth.loginButton}
      </SubmitButton>
    </form>
  );
}
