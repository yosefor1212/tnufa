import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { cronFailure, isCronAuthorized } from "@/features/cron";
import { sendTaskReminders } from "@/features/reminders";

/**
 * Task reminders (stage 9b), called every 5 minutes by Supabase pg_cron (Vercel Hobby allows a
 * daily cron only). Protected by CRON_SECRET; reads across users with SUPABASE_SECRET_KEY.
 */
export async function GET(request: Request) {
  await connection();
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 500 });
  try {
    return Response.json({ ok: true, reminders: await sendTaskReminders(admin, new Date()) });
  } catch (error) {
    // Before migration 0014 runs there is nothing to remind.
    if (isMissingColumn(error as { code?: string })) {
      return Response.json({ ok: true, reminders: null, note: "migration 0014 not run" });
    }
    return cronFailure("reminders", error);
  }
}
