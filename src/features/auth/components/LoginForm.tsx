"use client";

import Link from "next/link";
import { startTransition, useActionState, type FormEvent } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  FormErrors,
  FormMessage,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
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
  const { state, pending, onSubmit, ref } = useFormAction(signIn);
  const [resendState, resendAction, resending] = useActionState(resendConfirmation, undefined);
  const hashError = useHashError();
  // Errors from the sign-in itself show at the top (FormErrors); these come from the address bar.
  const linkError = state ? null : (hashError ?? initialError);
  // The "resend confirmation" button submits the same form to another action.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    if (submitter?.dataset.resend) {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      startTransition(() => resendAction(fd));
      return;
    }
    onSubmit(e);
  };
  const showResend = state ? Boolean(state.needsConfirmation) : Boolean(offerResend || hashError);

  return (
    <form ref={ref} onSubmit={submit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <TextField
        id="email"
        type="email"
        label={he.auth.email}
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        required
        error={state?.fieldErrors?.email}
      />
      <TextField
        id="password"
        type="password"
        label={he.auth.password}
        autoComplete="current-password"
        dir="ltr"
        required
        error={state?.fieldErrors?.password}
      />
      <div className="text-sm">
        <Link href="/forgot-password" className="text-brand-700 underline-offset-2 hover:underline">
          {he.auth.forgotPassword}
        </Link>
      </div>
      {!state && !hashError ? <FormMessage tone="success" message={initialNotice} /> : null}
      <FormMessage message={linkError} />
      {showResend ? (
        <div className="space-y-2">
          <Button
            type="submit"
            variant="secondary"
            className="w-full"
            data-resend="1"
            disabled={resending}
          >
            {resending ? he.common.loading : he.auth.resendConfirmation}
          </Button>
          <FormMessage message={resendState?.error} />
          <FormMessage tone="success" message={resendState?.success} />
        </div>
      ) : null}
      <SubmitButton pending={pending} className="w-full" pendingText={he.common.loading}>
        {he.auth.loginButton}
      </SubmitButton>
    </form>
  );
}
