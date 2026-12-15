import "server-only";
import { shortTime, todayIn } from "@/lib/dates";
import { canDo } from "@/lib/permissions";
import {
  DEFAULT_WORK_END,
  DEFAULT_WORK_START,
  calendarDays,
  gridHours,
  parseCalendarParams,
  urgencyRank,
} from "@/lib/planning";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { todayListTasks } from "@/features/today";
import type { TaskRow } from "@/types/database";
import type { ScheduleData, ScheduleTask } from "./types";

type Params = Record<string, string | string[] | undefined>;

/** Tasks planned on the days shown, and my open tasks without a day (to drag in). */
export async function getScheduleData(search: Params): Promise<ScheduleData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const params = parseCalendarParams(search, today);
  const days = calendarDays(params, profile.week_start);

  const [{ data: items }, { data: roles }] = await Promise.all([
    supabase.from("items").select("id, name").is("archived_at", null),
    supabase.from("item_members").select("item_id, role").eq("user_id", profile.id),
  ]);
  const names = new Map((items ?? []).map((i) => [i.id, i.name]));
  const editable = new Set(
    (roles ?? []).filter((r) => canDo(r.role, "editContent")).map((r) => r.item_id),
  );
  const ids = [...names.keys()];
  const [{ data: planned }, { data: open }] = ids.length
    ? await Promise.all([
        supabase
          .from("tasks")
          .select("*")
          .in("item_id", ids)
          .gte("scheduled_on", days[0])
          .lte("scheduled_on", days[days.length - 1]),
        supabase
          .from("tasks")
          .select("*")
          .in("item_id", ids)
          .eq("status", "open")
          .is("scheduled_on", null)
          .limit(200),
      ])
    : [{ data: [] }, { data: [] }];

  const toTask = (t: TaskRow): ScheduleTask => ({
    id: t.id,
    title: t.title,
    itemId: t.item_id,
    itemName: names.get(t.item_id) ?? "",
    date: t.scheduled_on,
    at: t.scheduled_at ? shortTime(t.scheduled_at) : null,
    durationMin: t.duration_min,
    urgency: t.urgency,
    kind: t.kind ?? "task",
    done: t.status === "done",
    canEdit: editable.has(t.item_id),
  });
  const tasks = (planned ?? []).map(toTask);
  // Today's column also holds my Today list (17א): tasks I picked without a day, and open ones
  // carried over from earlier days. Shown on today, where the Today screen shows them.
  const onToday = days.includes(today) && ids.length ? await todayExtras(ids) : [];
  const shownIds = new Set(tasks.map((t) => t.id));
  for (const t of onToday) {
    if (shownIds.has(t.id) || t.scheduled_on === today) continue;
    shownIds.add(t.id);
    tasks.push({ ...toTask(t), date: today });
  }
  const unplanned = (open ?? [])
    .filter((t) => !shownIds.has(t.id))
    .filter((t) => editable.has(t.item_id) && (!t.assignee_id || t.assignee_id === profile.id))
    .sort((a, b) => urgencyRank(a.urgency) - urgencyRank(b.urgency))
    .slice(0, 30)
    .map(toTask);
  const hours = gridHours(
    shortTime(profile.work_start ?? DEFAULT_WORK_START),
    shortTime(profile.work_end ?? DEFAULT_WORK_END),
    tasks.flatMap((t) => (t.at ? [{ at: t.at, durationMin: t.durationMin }] : [])),
  );
  return { params, today, days, gridStart: hours.start, gridEnd: hours.end, tasks, unplanned };

  async function todayExtras(itemIds: string[]): Promise<TaskRow[]> {
    const { data: selections } = await supabase
      .from("today_selections")
      .select("task_id, selected_on")
      .eq("user_id", profile.id)
      .is("removed_at", null);
    const picked = (selections ?? []).map((x) => x.task_id).slice(0, 300);
    const [{ data: pickedTasks }, { data: earlier }] = await Promise.all([
      picked.length
        ? supabase.from("tasks").select("*").in("id", picked)
        : Promise.resolve({ data: [] as TaskRow[] }),
      supabase
        .from("tasks")
        .select("*")
        .in("item_id", itemIds)
        .eq("status", "open")
        .lt("scheduled_on", today)
        .limit(300),
    ]);
    const lites = (items ?? []).map((i) => ({
      id: i.id,
      name: i.name,
      archived_at: null,
      shared: false,
      canPick: editable.has(i.id),
    }));
    const all = [...(pickedTasks ?? []), ...(earlier ?? [])];
    return todayListTasks(selections ?? [], all, lites, profile.id, today, profile.timezone);
  }
}
