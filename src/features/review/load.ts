import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, periodRange, startOfDayInstant, todayIn } from "@/lib/dates";
import { goalStatus, isActiveItem, isStuck, lastCompletionByItem } from "@/features/items";
import { sumByItem } from "@/features/focus";
import { isMissingTable } from "@/lib/supabase/missing-column";
import type { Database, ProfileRow } from "@/types/database";
import { buildReview } from "./logic";
import type { ReviewData, ReviewItem } from "./types";

type Profile = Pick<ProfileRow, "id" | "timezone" | "week_start" | "stuck_days">;

/**
 * Loads the weekly review of one user. Filters by membership explicitly, so it is
 * correct both with the user's own client (RLS) and with the server's client (cron).
 */
export async function loadReview(
  supabase: SupabaseClient<Database>,
  profile: Profile,
  now: Date = new Date(),
): Promise<{ review: ReviewData }> {
  const today = todayIn(profile.timezone, now);
  const from = startOfDayInstant(addDays(today, -6), profile.timezone).toISOString();
  const thisWeek = periodRange("week", today, profile.week_start).start;

  const [{ data: memberships, error }, { data: focus }, focusRows] = await Promise.all([
    supabase.from("item_members").select("item_id, role").eq("user_id", profile.id),
    supabase
      .from("weekly_focus")
      .select("week_of, item_id, position")
      .eq("user_id", profile.id)
      .gte("week_of", thisWeek),
    supabase
      .from("focus_sessions")
      .select("item_id, minutes")
      .eq("user_id", profile.id)
      .gte("started_at", from)
      .limit(2000),
  ]);
  if (error) throw error;
  const roleOf = new Map((memberships ?? []).map((m) => [m.item_id, m.role]));
  const ids = [...roleOf.keys()];

  const [{ data: items }, { data: events }, { data: tasks }] = ids.length
    ? await Promise.all([
        supabase.from("items").select("*").in("id", ids).is("archived_at", null),
        supabase
          .from("item_events")
          .select("item_id, kind, created_at")
          .in("item_id", ids)
          .gte("created_at", from),
        supabase
          .from("tasks")
          .select("item_id, completed_at")
          .in("item_id", ids)
          .not("completed_at", "is", null),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];

  const lastDone = lastCompletionByItem(tasks ?? []);
  const reviewItems: ReviewItem[] = (items ?? []).map((i) => ({
    id: i.id,
    name: i.name,
    is_paused: i.is_paused,
    parked: i.parked,
    archived_at: i.archived_at,
    role: roleOf.get(i.id) ?? "viewer",
    stuck: isStuck(i, lastDone.get(i.id) ?? null, profile.stuck_days, today, profile.timezone),
    active: isActiveItem(i),
    goal: goalStatus(i, today),
  }));

  const review = buildReview({
    items: reviewItems,
    events: events ?? [],
    today,
    weekStart: profile.week_start,
    focus: focus ?? [],
  });
  const names = new Map((items ?? []).map((i) => [i.id, i.name]));
  const sessions = focusRows.data ?? [];
  review.focus = isMissingTable(focusRows.error)
    ? null
    : {
        total: sessions.reduce((s, r) => s + r.minutes, 0),
        byItem: sumByItem(sessions).map((l) => ({
          ...l,
          name: l.id ? (names.get(l.id) ?? null) : null,
        })),
      };
  return { review };
}
