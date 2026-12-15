import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayIn, weekdayOf } from "@/lib/dates";
import { getSiteUrl } from "@/lib/env";
import { sendEmail, unsubscribeUrl } from "@/lib/email";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { buildWeeklyEmail, loadReview } from "@/features/review";
import type { Database } from "@/types/database";

/** Friday. The email goes out on Friday morning, Israel time. */
export const WEEKLY_EMAIL_DAY = 5;
export const WEEKLY_EMAIL_TIMEZONE = "Asia/Jerusalem";

export type WeeklyResult = { due: boolean; sent: number; failed: number; skipped: number };

/** Sends the weekly summary to everyone who turned it on (only on Fridays unless forced). */
export async function sendWeeklyEmails(
  admin: SupabaseClient<Database>,
  now: Date,
  force = false,
): Promise<WeeklyResult> {
  const due = force || weekdayOf(todayIn(WEEKLY_EMAIL_TIMEZONE, now)) === WEEKLY_EMAIL_DAY;
  const result: WeeklyResult = { due, sent: 0, failed: 0, skipped: 0 };
  if (!due) return result;

  // unsubscribe_token comes with migration 0020; before it, the email goes without the link.
  const { data: profiles, error } = await withColumnFallback<{
    data:
      | {
          id: string;
          email: string;
          timezone: string;
          week_start: number;
          stuck_days: number;
          unsubscribe_token?: string;
        }[]
      | null;
    error: { code?: string } | null;
  }>([
    () =>
      admin
        .from("profiles")
        .select("id, email, timezone, week_start, stuck_days, unsubscribe_token")
        .eq("weekly_email", true),
    () =>
      admin
        .from("profiles")
        .select("id, email, timezone, week_start, stuck_days")
        .eq("weekly_email", true),
  ]);
  if (error) throw error;

  const site = getSiteUrl();
  for (const p of profiles ?? []) {
    if (!p.email) {
      result.skipped += 1;
      continue;
    }
    const { review } = await loadReview(admin, p, now);
    const unsubscribe = p.unsubscribe_token ? unsubscribeUrl(site, p.unsubscribe_token) : null;
    const status = await sendEmail(buildWeeklyEmail(p.email, review, site, unsubscribe));
    if (status === "sent") result.sent += 1;
    else if (status === "failed") result.failed += 1;
    else result.skipped += 1;
  }
  return result;
}
