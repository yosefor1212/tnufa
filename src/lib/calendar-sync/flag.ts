/** Google Calendar two-way sync (11d): off until GOOGLE_CALENDAR_SYNC_ENABLED=true and its secrets are set. */
export function calendarSyncEnabled(): boolean {
  return (
    process.env.GOOGLE_CALENDAR_SYNC_ENABLED === "true" &&
    Boolean(process.env.GOOGLE_CALENDAR_CLIENT_ID) &&
    Boolean(process.env.GOOGLE_CALENDAR_CLIENT_SECRET) &&
    Boolean(process.env.CALENDAR_TOKEN_KEY)
  );
}

/** Its own OAuth consent, separate from signing in: the login never asks for the calendar. */
export const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";
