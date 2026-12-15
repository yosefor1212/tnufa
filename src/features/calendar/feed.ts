import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, todayIn } from "@/lib/dates";
import { getSiteUrl } from "@/lib/env";
import { he } from "@/lib/i18n/he";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { calendarIcs, taskEventLines } from "@/features/export";
import type { Database } from "@/types/database";
import { inFeed, rruleOf, type FeedFilters } from "./filters";

/** How far back open tasks still show (late ones), and how far ahead. */
const PAST_DAYS = 30;
const AHEAD_DAYS = 400;

/**
 * The ICS calendar behind a personal feed link (11c). Read with the secret key, by the token:
 * the owner's open tasks with a day, in items they're in (not tasks assigned to someone else),
 * filtered. null = no such link (or it was renewed / turned off).
 */
export async function buildFeed(
  admin: SupabaseClient<Database>,
  token: string,
  filters: FeedFilters,
  now: Date,
): Promise<string | null> {
  const { data: feed, error } = await admin
    .from("calendar_feeds")
    .select("user_id")
    .eq("token", token)
    .is("revoked_at", null)
    .maybeSingle();
  if (isMissingTable(error) || !feed) return null;
  if (error) throw error;
  const userId = feed.user_id;

  const [{ data: profile }, { data: mine }] = await Promise.all([
    admin.from("profiles").select("timezone").eq("id", userId).maybeSingle(),
    admin.from("item_members").select("item_id").eq("user_id", userId),
  ]);
  const timeZone = profile?.timezone ?? "Asia/Jerusalem";
  const ids = (mine ?? []).map((m) => m.item_id);
  if (!ids.length) return calendarIcs([], he.calendarFeed.calendarName);

  const [{ data: items }, { data: members }, { data: tasks }] = await Promise.all([
    admin.from("items").select("id, name").in("id", ids).is("archived_at", null),
    admin.from("item_members").select("item_id").in("item_id", ids),
    admin.from("tasks").select("*").in("item_id", ids).eq("status", "open"),
  ]);
  const names = new Map((items ?? []).map((i) => [i.id, i.name]));
  const counts = new Map<string, number>();
  for (const m of members ?? []) counts.set(m.item_id, (counts.get(m.item_id) ?? 0) + 1);
  const shared = new Set([...counts].filter(([, n]) => n > 1).map(([id]) => id));

  const today = todayIn(timeZone, now);
  const from = addDays(today, -PAST_DAYS);
  const to = addDays(today, AHEAD_DAYS);
  const site = getSiteUrl();
  const events = (tasks ?? [])
    .filter((t) => names.has(t.item_id))
    .filter((t) => !t.assignee_id || t.assignee_id === userId)
    .filter((t) => inFeed(t, filters, shared))
    .filter((t) => {
      const day = (t.scheduled_on ?? t.due_on) as string;
      return day >= from && day <= to;
    })
    .slice(0, 2000)
    .map((t) =>
      taskEventLines(t, {
        itemName: names.get(t.item_id) ?? "",
        url: `${site}/items/${t.item_id}`,
        timeZone,
        now,
        alarm: Boolean(t.remind),
        rrule: rruleOf(t.recurrence),
      }),
    )
    .filter((e): e is string[] => e !== null);
  return calendarIcs(events, he.calendarFeed.calendarName);
}
