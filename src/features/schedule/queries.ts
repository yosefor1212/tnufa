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
  const unplanned = (open ?? [])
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
}
