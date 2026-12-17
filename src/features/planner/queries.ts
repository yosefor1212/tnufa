import "server-only";
import { periodRange, todayIn, isLocalDate, type LocalDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { buildPlanPeriod, type PlanPeriod, type PlanTask } from "./logic";

export type PlannerData = {
  period: "week" | "month";
  anchor: LocalDate;
  start: LocalDate;
  end: LocalDate;
  today: LocalDate;
  weekStart: number;
  plan: PlanPeriod;
};

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Open tasks of my active items, laid out over the chosen week or month. */
export async function getPlannerData(search: Search): Promise<PlannerData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const period = one(search.period) === "month" ? "month" : "week";
  const anchor = isLocalDate(one(search.date)) ? one(search.date) : today;
  const { start, end } = periodRange(period, anchor, profile.week_start);

  const { data: items } = await supabase.from("items").select("id, name").is("archived_at", null);
  const names = new Map((items ?? []).map((i) => [i.id, i.name]));
  const { data: rows } = names.size
    ? await supabase
        .from("tasks")
        .select("id, title, item_id, scheduled_on, due_on, duration_min, urgency, assignee_id")
        .eq("status", "open")
        .in("item_id", [...names.keys()])
        .or(`assignee_id.is.null,assignee_id.eq.${profile.id}`)
        .order("created_at", { ascending: false })
        .limit(2000)
    : { data: [] };
  const tasks: PlanTask[] = (rows ?? []).map((t) => ({
    id: t.id,
    title: t.title,
    itemId: t.item_id,
    itemName: names.get(t.item_id) ?? "",
    scheduledOn: t.scheduled_on,
    dueOn: t.due_on,
    durationMin: t.duration_min,
    urgency: t.urgency,
  }));
  return {
    period,
    anchor,
    start,
    end,
    today,
    weekStart: profile.week_start,
    plan: buildPlanPeriod({ start, end, tasks, today, keepEmptyDays: period === "week" }),
  };
}
