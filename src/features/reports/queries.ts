import "server-only";
import { periodInstants, periodRange, shiftPeriod, toLocalDate, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { getMyFocusTotals } from "@/features/focus";
import { comparePeriods } from "./compare";
import { countByItem, countByMember } from "./logic";
import { parseReportParams } from "./params";
import type { CompletedTask, ReportData, ReportItem } from "./types";

/** Changes that reports list (besides completed tasks). */
const REPORTED_EVENTS = [
  "stage",
  "type",
  "pause",
  "resume",
  "archive",
  "restore",
  "goal",
  "goal_progress",
] as const;

type Search = Record<string, string | string[] | undefined>;

/**
 * Completed tasks and item changes in a period, by the user's time zone and
 * week start. Archived items are included. RLS limits everything to items the
 * user is a member of.
 */
export async function getReport(search: Search): Promise<ReportData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const params = parseReportParams(search, today);
  const weekStart = profile.week_start;
  const range = periodRange(params.period, params.date, weekStart);

  const { data: itemRows, error: itemsError } = await supabase
    .from("items")
    .select("id, name, archived_at")
    .order("name");
  if (itemsError) throw itemsError;
  const items: ReportItem[] = itemRows.map((i) => ({
    id: i.id,
    name: i.name,
    archived: i.archived_at !== null,
  }));
  const itemId = items.some((i) => i.id === params.itemId) ? params.itemId : null;
  const fixedParams = { ...params, itemId };

  const base = {
    params: fixedParams,
    today,
    timeZone: profile.timezone,
    weekStart,
    currentUserId: profile.id,
    items,
    isCurrentPeriod: range.start <= today && today <= range.end,
  };
  if (params.mode === "item" && !itemId) {
    return {
      ...base,
      needsItem: true,
      tasks: [],
      byItem: [],
      byMember: null,
      events: [],
      names: {},
      overdue: [],
      focus: null,
      comparison: null,
    };
  }

  const { from, to } = periodInstants(params.period, params.date, weekStart, profile.timezone);
  let tasksQuery = supabase
    .from("tasks")
    .select("id, title, item_id, completed_at, completed_by, due_on")
    .eq("status", "done")
    .gte("completed_at", from)
    .lt("completed_at", to)
    .order("completed_at", { ascending: false })
    .limit(5000);
  let eventsQuery = supabase
    .from("item_events")
    .select("*")
    .in("kind", [...REPORTED_EVENTS])
    .gte("created_at", from)
    .lt("created_at", to)
    .order("created_at", { ascending: false })
    .limit(1000);
  if (params.mode === "mine") {
    tasksQuery = tasksQuery.eq("completed_by", profile.id);
    eventsQuery = eventsQuery.eq("user_id", profile.id);
  }
  if (itemId) {
    tasksQuery = tasksQuery.eq("item_id", itemId);
    eventsQuery = eventsQuery.eq("item_id", itemId);
  }

  // Open tasks past their due date: mine (or unassigned) in "mine", the item's in "item" mode.
  let overdueQuery = supabase
    .from("tasks")
    .select("id, title, item_id, due_on, assignee_id")
    .eq("status", "open")
    .lt("due_on", today)
    .in(
      "item_id",
      items.filter((i) => !i.archived).map((i) => i.id),
    )
    .order("due_on")
    .limit(200);
  if (params.mode === "mine")
    overdueQuery = overdueQuery.or(`assignee_id.is.null,assignee_id.eq.${profile.id}`);
  if (itemId) overdueQuery = overdueQuery.eq("item_id", itemId);

  const [
    { data: taskRows, error: tasksError },
    { data: events, error: eventsError },
    members,
    { data: overdueRows },
    focus,
  ] = await Promise.all([
    tasksQuery,
    eventsQuery,
    params.mode === "item" && itemId
      ? supabase.from("item_members").select("user_id").eq("item_id", itemId)
      : Promise.resolve({ data: null }),
    overdueQuery,
    getMyFocusTotals(from, to, itemId),
  ]);
  if (tasksError) throw tasksError;
  if (eventsError) throw eventsError;

  const tasks: CompletedTask[] = taskRows.map((t) => ({
    id: t.id,
    title: t.title,
    itemId: t.item_id,
    completedAt: t.completed_at ?? "",
    completedBy: t.completed_by,
    late: Boolean(
      t.due_on && t.completed_at && toLocalDate(t.completed_at, profile.timezone) > t.due_on,
    ),
  }));

  const userIds = [
    ...new Set(
      [...tasks.map((t) => t.completedBy), ...events.map((e) => e.user_id)].filter(
        (id): id is string => Boolean(id),
      ),
    ),
  ];
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, display_name, email").in("id", userIds)
    : { data: [] };
  const names = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.display_name || p.email]));

  // Stage 2 part 5: the same numbers for the period before, for "compared to last week".
  const prev = periodInstants(
    params.period,
    shiftPeriod(params.period, params.date, -1, weekStart),
    weekStart,
    profile.timezone,
  );
  let prevQuery = supabase
    .from("tasks")
    .select("id, completed_at, due_on")
    .eq("status", "done")
    .gte("completed_at", prev.from)
    .lt("completed_at", prev.to)
    .limit(5000);
  if (params.mode === "mine") prevQuery = prevQuery.eq("completed_by", profile.id);
  if (itemId) prevQuery = prevQuery.eq("item_id", itemId);
  const [{ data: prevRows }, prevFocus] = await Promise.all([
    prevQuery,
    getMyFocusTotals(prev.from, prev.to, itemId),
  ]);
  const comparison = comparePeriods(
    {
      done: tasks.length,
      late: tasks.filter((t) => t.late).length,
      focusMinutes: focus?.total ?? 0,
    },
    {
      done: (prevRows ?? []).length,
      late: (prevRows ?? []).filter(
        (t) =>
          t.due_on && t.completed_at && toLocalDate(t.completed_at, profile.timezone) > t.due_on,
      ).length,
      focusMinutes: prevFocus?.total ?? 0,
    },
  );

  const shared = (members.data?.length ?? 0) > 1;
  return {
    ...base,
    needsItem: false,
    tasks,
    byItem: countByItem(tasks, items),
    byMember: shared
      ? countByMember(tasks, (id) =>
          id === profile.id ? he.items.you : ((id && names[id]) ?? he.items.formerMember),
        )
      : null,
    events,
    names,
    overdue: (overdueRows ?? []).map((t) => ({
      id: t.id,
      title: t.title,
      itemId: t.item_id,
      dueOn: t.due_on ?? "",
    })),
    focus,
    comparison,
  };
}
