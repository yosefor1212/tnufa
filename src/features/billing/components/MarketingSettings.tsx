"use client";

import { he } from "@/lib/i18n/he";
import { FormErrors, FormMessage, SubmitButton, TextField, useFormAction } from "@/components/ui";
import { updateMarketing } from "../actions";

type Props = {
  phone: string | null;
  email: boolean;
  whatsapp: boolean;
  sms: boolean;
  /** "13.01.2027", when the free month is still running. */
  trialUntil: string | null;
};

export function MarketingSettings({ phone, email, whatsapp, sms, trialUntil }: Props) {
  const t = he.billing.marketing;
  const { state, pending, onSubmit, ref } = useFormAction(updateMarketing);
  const channels = [
    { name: "marketing_email", label: t.email, on: email },
    { name: "marketing_whatsapp", label: t.whatsapp, on: whatsapp },
    { name: "marketing_sms", label: t.sms, on: sms },
  ];
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <p className="text-muted">{t.intro}</p>
      {trialUntil && (
        <p className="bg-brand-50 text-brand-800 rounded-2xl p-3 font-medium">
          {t.trialUntil(trialUntil)}
        </p>
      )}
      <FormErrors result={state} />
      <fieldset>
        <legend className="mb-1 font-semibold">{t.channelsLegend}</legend>
        {channels.map((c) => (
          <label key={c.name} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name={c.name}
              defaultChecked={c.on}
              className="accent-brand-700 size-5"
            />
            {c.label}
          </label>
        ))}
      </fieldset>
      <TextField
        id="phone"
        type="tel"
        label={he.billing.consent.phone}
        hint={he.billing.consent.phoneHint}
        autoComplete="tel"
        inputMode="tel"
        dir="ltr"
        maxLength={20}
        defaultValue={phone ?? ""}
        error={state?.fieldErrors?.phone}
      />
      <FormMessage tone="success" message={state?.success} />
      <SubmitButton pending={pending}>{t.save}</SubmitButton>
    </form>
  );
}
