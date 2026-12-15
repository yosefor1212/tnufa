"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isMarketingChannel, normalizePhone } from "@/lib/billing/consent";
import { fieldErrors, type FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export type BillingFormState = FormResult | undefined;

/** Settings: which marketing channels, and the phone number. Each change is logged by a trigger. */
export async function updateMarketing(
  _prev: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const t = he.billing;
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const whatsapp = formData.get("marketing_whatsapp") === "on";
  const sms = formData.get("marketing_sms") === "on";
  const errors = fieldErrors({
    phone:
      phone === "invalid"
        ? t.consent.invalidPhone
        : !phone && (whatsapp || sms)
          ? t.marketing.needsPhone
          : null,
  });
  if (Object.keys(errors).length) return { fieldErrors: errors };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .update({
      phone: phone === "invalid" ? null : phone,
      marketing_email: formData.get("marketing_email") === "on",
      marketing_whatsapp: whatsapp,
      marketing_sms: sms,
    })
    .eq("id", userId);
  if (error)
    return { error: isMissingColumn(error) ? t.marketing.notReady : he.common.genericError };
  revalidatePath("/settings");
  return { success: t.marketing.savedOk };
}

/** The unsubscribe link in emails: no login, by the personal token and one channel. */
export async function unsubscribe(
  _prev: BillingFormState,
  formData: FormData,
): Promise<BillingFormState> {
  const t = he.billing.unsubscribe;
  const token = String(formData.get("token") ?? "");
  const channel = formData.get("channel");
  if (!/^[0-9a-f-]{36}$/i.test(token) || !isMarketingChannel(channel)) return { error: t.invalid };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("unsubscribe_marketing", {
    p_token: token,
    p_channel: channel,
  });
  return !error && data === true ? { success: t.done } : { error: t.invalid };
}
