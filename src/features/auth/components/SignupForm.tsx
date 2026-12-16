"use client";

import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { FormErrors, FormMessage, SubmitButton, TextField, useFormAction } from "@/components/ui";
import { signUp } from "../actions";

export function SignupForm({
  next,
  email,
  referral,
}: {
  next?: string;
  email?: string;
  /** 17ז: ?ref= from a "שיתוף תנופה" link, kept with the new account. */
  referral?: string;
}) {
  const { state, pending, onSubmit, ref } = useFormAction(signUp);
  if (state?.success) return <FormMessage tone="success" message={state.success} />;
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      {referral ? <input type="hidden" name="ref" value={referral} /> : null}
      <TextField
        id="displayName"
        label={he.auth.displayName}
        autoComplete="name"
        error={state?.fieldErrors?.displayName}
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
        error={state?.fieldErrors?.email}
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
        error={state?.fieldErrors?.password}
        required
      />
      <TextField
        id="phone"
        type="tel"
        label={he.billing.consent.phone}
        hint={he.billing.consent.phoneHint}
        autoComplete="tel"
        inputMode="tel"
        dir="ltr"
        maxLength={20}
        error={state?.fieldErrors?.phone}
      />
      <div className="border-line bg-surface rounded-2xl border p-3">
        <label className="flex min-h-11 items-start gap-3">
          <input
            type="checkbox"
            name="marketing"
            aria-describedby="marketing-note"
            className="accent-brand-700 mt-1 size-5 shrink-0"
          />
          <span>{he.billing.consent.wording}</span>
        </label>
        <p id="marketing-note" className="text-muted mt-1 ps-8 text-sm">
          {he.billing.consent.trialNote}
        </p>
      </div>
      <SubmitButton pending={pending} className="w-full" pendingText={he.common.loading}>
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
