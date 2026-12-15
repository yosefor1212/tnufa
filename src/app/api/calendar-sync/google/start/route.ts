import { connection } from "next/server";
import { calendarSyncEnabled } from "@/lib/calendar-sync";

/**
 * Connecting Google Calendar (11d): off until GOOGLE_CALENDAR_SYNC_ENABLED and its secrets are set.
 * When on: sends the logged-in user to Google's own consent for the calendar only
 * (googleAuthUrl in lib/calendar-sync/google.ts), with a state tied to the session.
 */
export async function GET() {
  await connection();
  if (!calendarSyncEnabled()) {
    return Response.json({ error: "calendar sync disabled" }, { status: 503 });
  }
  return Response.json({ error: "not implemented yet" }, { status: 501 });
}
