import { connection } from "next/server";
import { calendarSyncEnabled } from "@/lib/calendar-sync";

/**
 * Google's answer after consent (11d): off for now. When on: check the state, exchangeCode,
 * encryptToken(refresh_token) into calendar_connections (secret key), then the first sync.
 */
export async function GET() {
  await connection();
  if (!calendarSyncEnabled()) {
    return Response.json({ error: "calendar sync disabled" }, { status: 503 });
  }
  return Response.json({ error: "not implemented yet" }, { status: 501 });
}
