import "server-only";
import { addDays, toLocalDate, todayIn, type LocalDate } from "@/lib/dates";
import { canDo } from "@/lib/permissions";
import { habitStats, parseRecurrence, recurrenceLabel, yearMap, MAP_WEEKS } from "@/lib/planning";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { Habit, HabitsData } from "./types";

/**
 * My habits (14ב): open recurring tasks whose rule is marked as a habit, on items I can see,
 * assigned to me or to nobody. Each series' done occurrences give the streak and the yearly map.
 */
export async function getHabits(): Promise<HabitsData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);

  const [{ data: items }, { data: roles }] = await Promise.all([
    supabase.from("items").select("id, name").is("archived_at", null),
    supabase.from("item_members").select("item_id, role").eq("user_id", profile.id),
  ]);
  const names = new Map((items ?? []).map((i) => [i.id, i.name]));
  const roleOf = new Map((roles ?? []).map((r) => [r.item_id, r.role]));
  const ids = [...names.keys()];
  if (!ids.length) return { today, habits: [] };

  const { data: open } = await supabase
    .from("tasks")
    .select("id, item_id, series_id, recurrence, scheduled_on, assignee_id")
    .in("item_id", ids)
    .eq("status", "open")
    .eq("recurrence->>habit", "true")
    .not("series_id", "is", null)
    .or(`assignee_id.is.null,assignee_id.eq.${profile.id}`)
    .order("scheduled_on")
    .limit(200);
  // One open occurrence per series (the earliest, if a series has more than one).
  const series = new Map<string, NonNullable<typeof open>[number]>();
  for (const t of open ?? [])
    if (t.series_id && !series.has(t.series_id)) series.set(t.series_id, t);
  if (!series.size) return { today, habits: [] };

  const from = addDays(today, -7 * (MAP_WEEKS + 60));
  const { data: done } = await supabase
    .from("tasks")
    .select("series_id, scheduled_on, completed_at")
    .in("series_id", [...series.keys()])
    .eq("status", "done")
    .gte("completed_at", `${from}T00:00:00Z`)
    .limit(10000);
  const doneBy = new Map<string, Map<LocalDate, number>>();
  for (const t of done ?? []) {
    if (!t.series_id) continue;
    const day =
      t.scheduled_on ?? (t.completed_at ? toLocalDate(t.completed_at, profile.timezone) : null);
    if (!day) continue;
    const counts = doneBy.get(t.series_id) ?? new Map<LocalDate, number>();
    counts.set(day, (counts.get(day) ?? 0) + 1);
    doneBy.set(t.series_id, counts);
  }

  const habits: Habit[] = [];
  for (const [seriesId, t] of series) {
    const rule = parseRecurrence(t.recurrence);
    if (!rule) continue;
    const counts = doneBy.get(seriesId) ?? new Map<LocalDate, number>();
    const map = yearMap(counts, today, profile.week_start);
    habits.push({
      seriesId,
      title: rule.template.title,
      itemId: t.item_id,
      itemName: names.get(t.item_id) ?? "",
      ruleLabel: recurrenceLabel(rule),
      openTaskId: t.scheduled_on && t.scheduled_on <= today ? t.id : null,
      canEdit: canDo(roleOf.get(t.item_id), "editContent"),
      stats: habitStats(rule, counts, today, profile.week_start),
      map,
      yearDays: map.flat().filter((c) => c.count > 0).length,
    });
  }
  habits.sort((a, b) => b.stats.current - a.stats.current || a.title.localeCompare(b.title, "he"));
  return { today, habits };
}
