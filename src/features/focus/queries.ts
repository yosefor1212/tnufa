import "server-only";
import { addDays, periodRange, startOfDayInstant, todayIn } from "@/lib/dates";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { sumByItem, type FocusLine } from "./logic";

export type FocusItem = { id: string; name: string };

export type FocusPageData = {
  items: FocusItem[];
  /** From ?item=, when it's one of mine. */
  defaultItemId: string | null;
  /** Null before migration 0029. */
  todayMinutes: number | null;
  week: (FocusLine & { name: string | null })[];
};

type Search = Record<string, string | string[] | undefined>;

/** The focus page: items to pick from, today's minutes and this week by item. */
export async function getFocusPage(search: Search): Promise<FocusPageData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const weekStart = periodRange("week", today, profile.week_start).start;
  const [{ data: items }, { data: rows, error }] = await Promise.all([
    supabase
      .from("items")
      .select("id, name")
      .is("archived_at", null)
      .order("updated_at", { ascending: false }),
    supabase
      .from("focus_sessions")
      .select("item_id, minutes, started_at")
      .eq("user_id", profile.id)
      .gte("started_at", startOfDayInstant(weekStart, profile.timezone).toISOString())
      .limit(2000),
  ]);
  const list = (items ?? []).map((i) => ({ id: i.id, name: i.name }));
  const names = new Map(list.map((i) => [i.id, i.name]));
  const wanted = typeof search.item === "string" ? search.item : null;
  const todayFrom = startOfDayInstant(today, profile.timezone).getTime();
  const todayTo = startOfDayInstant(addDays(today, 1), profile.timezone).getTime();
  const sessions = rows ?? [];
  return {
    items: list,
    defaultItemId: wanted && names.has(wanted) ? wanted : null,
    todayMinutes: isMissingTable(error)
      ? null
      : sessions
          .filter((s) => {
            const t = new Date(s.started_at).getTime();
            return t >= todayFrom && t < todayTo;
          })
          .reduce((sum, s) => sum + s.minutes, 0),
    week: sumByItem(sessions).map((l) => ({ ...l, name: l.id ? (names.get(l.id) ?? null) : null })),
  };
}

export type FocusTotals = { total: number; byItem: FocusLine[] };

/** My focus minutes between two instants (optionally one item). Null before migration 0029. */
export async function getMyFocusTotals(
  from: string,
  to: string,
  itemId: string | null,
): Promise<FocusTotals | null> {
  const profile = await requireProfile();
  const supabase = await createClient();
  let q = supabase
    .from("focus_sessions")
    .select("item_id, minutes")
    .eq("user_id", profile.id)
    .gte("started_at", from)
    .lt("started_at", to)
    .limit(5000);
  if (itemId) q = q.eq("item_id", itemId);
  const { data, error } = await q;
  if (isMissingTable(error)) return null;
  const rows = data ?? [];
  return { total: rows.reduce((s, r) => s + r.minutes, 0), byItem: sumByItem(rows) };
}
