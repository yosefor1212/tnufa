import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  cronFailure,
  isCronAuthorized,
  sendTrialReminders,
  sendWeeklyEmails,
} from "@/features/cron";
import { sendDailyPushes } from "@/features/push";
import { expireSubscriptions } from "@/features/billing";
import { billingEnabled } from "@/lib/billing/flag";

/**
 * Daily scheduled job (vercel.json → crons): morning phone notifications every day,
 * on Fridays the weekly summary email, and (when payments are on) the free-month reminder.
 * Protected by CRON_SECRET; reads across users with SUPABASE_SECRET_KEY.
 * `?force=weekly` sends the weekly email on any day (still needs the secret), for testing.
 */
export async function GET(request: Request) {
  await connection();
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 500 });

  const now = new Date();
  const force = new URL(request.url).searchParams.get("force");
  try {
    const weekly = await sendWeeklyEmails(admin, now, force === "weekly");
    const push = await sendDailyPushes(admin, now);
    const trial = await sendTrialReminders(admin, now);
    // paid periods that ended go back to Free (only once payments are on)
    const expired = billingEnabled() ? await expireSubscriptions(admin, now) : 0;
    return Response.json({ ok: true, weekly, push, trial, expired });
  } catch (error) {
    return cronFailure("daily", error);
  }
}
