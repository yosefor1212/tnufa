"use client";

import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton, useFormAction } from "@/components/ui";
import type { MarketingChannel } from "@/types/database";
import { unsubscribe } from "../actions";

export function UnsubscribeForm({ token, channel }: { token: string; channel: MarketingChannel }) {
  const t = he.billing.unsubscribe;
  const { state, pending, onSubmit, ref } = useFormAction(unsubscribe);
  if (state?.success) return <FormMessage tone="success" message={state.success} />;
  return (
    <form ref={ref} onSubmit={onSubmit} className="space-y-4">
      {state?.error && (
        <p role="alert" data-form-error tabIndex={-1} className="text-red-800">
          {t.invalid}{" "}
          <Link href="/settings" className="underline">
            {t.settingsLink}
          </Link>
        </p>
      )}
      <p className="text-lg">{t.question(t.channelName[channel])}</p>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="channel" value={channel} />
      <SubmitButton pending={pending}>{t.confirm}</SubmitButton>
    </form>
  );
}
