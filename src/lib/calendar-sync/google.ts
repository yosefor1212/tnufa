import { GOOGLE_CALENDAR_SCOPE } from "./flag";
import type { GoogleEvent } from "./google-map";

/**
 * Google Calendar API client (11d), infrastructure only: called only while
 * calendarSyncEnabled(). Env: GOOGLE_CALENDAR_CLIENT_ID / _SECRET (a separate OAuth client from
 * the login's), CALENDAR_TOKEN_KEY (encrypts refresh tokens). See docs/calendar-sync.md.
 */
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const API = "https://www.googleapis.com/calendar/v3";

export function googleAuthUrl(state: string, redirectUri: string): string {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GOOGLE_CALENDAR_SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "false",
    state,
  });
  return `${AUTH}?${p}`;
}

async function tokenRequest(body: Record<string, string>) {
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET ?? "",
      ...body,
    }),
  });
  if (!res.ok) throw new Error(`google token ${res.status}`);
  return (await res.json()) as { access_token: string; refresh_token?: string };
}

export const exchangeCode = (code: string, redirectUri: string) =>
  tokenRequest({ code, redirect_uri: redirectUri, grant_type: "authorization_code" });

export const refreshAccess = (refreshToken: string) =>
  tokenRequest({ refresh_token: refreshToken, grant_type: "refresh_token" });

async function api<T>(access: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${access}`, "content-type": "application/json" },
  });
  if (res.status === 204) return undefined as T;
  if (!res.ok) throw new Error(`google calendar ${res.status}`);
  return (await res.json()) as T;
}

/** Creates or updates the task's event; returns its id and etag. */
export function upsertEvent(
  access: string,
  calendarId: string,
  event: GoogleEvent,
  eventId?: string,
) {
  const base = `/calendars/${encodeURIComponent(calendarId)}/events`;
  return eventId
    ? api<GoogleEvent & { etag: string }>(access, `${base}/${encodeURIComponent(eventId)}`, {
        method: "PATCH",
        body: JSON.stringify(event),
      })
    : api<GoogleEvent & { etag: string }>(access, base, {
        method: "POST",
        body: JSON.stringify(event),
      });
}

export function deleteEvent(access: string, calendarId: string, eventId: string) {
  return api<void>(
    access,
    `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`,
    { method: "DELETE" },
  );
}

/** Changes since the last sync (incremental, by syncToken), only events Tnufa created. */
export function listChanges(access: string, calendarId: string, syncToken: string | null) {
  const p = new URLSearchParams({ privateExtendedProperty: "tnufaTaskId", showDeleted: "true" });
  if (syncToken) p.set("syncToken", syncToken);
  return api<{ items: GoogleEvent[]; nextSyncToken?: string; nextPageToken?: string }>(
    access,
    `/calendars/${encodeURIComponent(calendarId)}/events?${p}`,
  );
}
