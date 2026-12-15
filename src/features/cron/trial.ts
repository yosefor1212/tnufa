import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { billingEnabled } from "@/lib/billing/flag";
import { formatDate, toLocalDate } from "@/lib/dates";
import { escapeHtml, sendEmail, unsubscribeFooter, unsubscribeUrl, type Email } from "@/lib/email";
import { getSiteUrl } from "@/lib/env";
import { he } from "@/lib/i18n/he";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import type { Database } from "@/types/database";

export type TrialResult = { on: boolean; sent: number; failed: number; skipped: number };

const DAY = 86_400_000;

export function buildTrialEmail(
  to: string,
  name: string,
  endsOn: string,
  siteUrl: string,
  unsubscribe: string | null,
): Email {
  const t = he.billing.trialEmail;
  const link = `${siteUrl}/pricing`;
  const foot = unsubscribeFooter(unsubscribe, escapeHtml);
  const text = [t.greeting(name), t.body(endsOn), `${t.cta}: ${link}`].join("\n\n") + foot.text;
  const html = `<!doctype html><html lang="he" dir="rtl"><body style="margin:0;background:#f4f6f1;font-family:Arial,Helvetica,sans-serif;color:#0f2a20">
<div dir="rtl" style="max-width:520px;margin:24px auto;background:#fff;border-radius:24px;padding:28px;text-align:right">
<p style="font-size:20px;font-weight:bold;color:#0f3d2e;margin:0 0 8px">${escapeHtml(he.app.name)}</p>
<p style="font-size:16px;margin:0 0 8px">${escapeHtml(t.greeting(name))}</p>
<p style="font-size:16px;line-height:1.6;margin:0">${escapeHtml(t.body(endsOn))}</p>
<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="display:inline-block;background:#0f3d2e;color:#fff;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:12px">${escapeHtml(t.cta)}</a></p>
${foot.html}
</div></body></html>`;
  return { to, subject: t.subject, text, html };
}

/**
 * The reminder 3 days before the free month ends (10b), once per user.
 * Only while payments are on (BILLING_ENABLED): until then nobody moves back to Free.
 */
export async function sendTrialReminders(
  admin: SupabaseClient<Database>,
  now: Date,
): Promise<TrialResult> {
  const result: TrialResult = { on: billingEnabled(), sent: 0, failed: 0, skipped: 0 };
  if (!result.on) return result;
  const { data, error } = await admin
    .from("profiles")
    .select("id, email, display_name, timezone, trial_ends_at, unsubscribe_token")
    .gt("trial_ends_at", now.toISOString())
    .lte("trial_ends_at", new Date(now.getTime() + 3 * DAY).toISOString())
    .is("trial_reminded_at", null);
  if (isMissingColumn(error)) return result;
  if (error) throw error;

  const site = getSiteUrl();
  for (const p of data ?? []) {
    if (!p.email || !p.trial_ends_at) {
      result.skipped += 1;
      continue;
    }
    const endsOn = formatDate(toLocalDate(p.trial_ends_at, p.timezone));
    const unsubscribe = p.unsubscribe_token ? unsubscribeUrl(site, p.unsubscribe_token) : null;
    const status = await sendEmail(
      buildTrialEmail(p.email, p.display_name, endsOn, site, unsubscribe),
    );
    if (status === "sent") {
      result.sent += 1;
      await admin.from("profiles").update({ trial_reminded_at: now.toISOString() }).eq("id", p.id);
    } else if (status === "failed") result.failed += 1;
    else result.skipped += 1;
  }
  return result;
}
