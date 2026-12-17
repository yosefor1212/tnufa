import "server-only";
import { daysBetween, minutesNowIn, toLocalDate, todayIn } from "@/lib/dates";
import { canDo } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { isActiveItem, isInTheWorks, isStuck, lastCompletionByItem } from "@/features/items";
import {
  buildOverdueTasks,
  buildPickerTasks,
  buildTodayList,
  withPlannedTasks,
  type ItemLite,
  type SelectionLite,
} from "./logic";
import { greetingFor, streakDays } from "./day-view";
import type { MemberRole } from "@/types/database";
import {
  ALERT_SNOOZE_DAYS,
  FOCUS_ALERT,
  TIP_KINDS,
  stuckAlertKind,
  tipAlertKind,
  type TodayData,
} from "./types";

/** My "today" list plus the open tasks I can add to it. */
export async function getTodayData(): Promise<TodayData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);

  // RLS returns only items I'm a member of; tasks only of those items.
  const selectionsQuery = (columns: string) =>
    supabase
      .from("today_selections")
      .select(columns)
      .eq("user_id", profile.id)
      .is("removed_at", null);
  const [withPosition, { data: items, error: itemsError }] = await Promise.all([
    selectionsQuery("task_id, selected_on, position"),
    supabase.from("items").select("*").is("archived_at", null),
  ]);
  // Before migration 0036 there is no position column: read the list without it.
  const plain = withPosition.error ? await selectionsQuery("task_id, selected_on") : null;
  const selError = plain ? plain.error : withPosition.error;
  const selections = ((plain ?? withPosition).data ?? []) as unknown as SelectionLite[];
  if (selError) throw selError;
  if (itemsError) throw itemsError;

  const itemIds = items.map((i) => i.id);
  const [{ data: tasks, error: tasksError }, { data: members }] = itemIds.length
    ? await Promise.all([
        supabase.from("tasks").select("*").in("item_id", itemIds),
        supabase.from("item_members").select("item_id, user_id, role").in("item_id", itemIds),
      ])
    : [{ data: [], error: null }, { data: [] }];
  if (tasksError) throw tasksError;

  const memberCount = new Map<string, number>();
  const myRole = new Map<string, MemberRole>();
  for (const m of members ?? []) {
    memberCount.set(m.item_id, (memberCount.get(m.item_id) ?? 0) + 1);
    if (m.user_id === profile.id) myRole.set(m.item_id, m.role);
  }
  const itemLites: ItemLite[] = items.map((i) => ({
    id: i.id,
    name: i.name,
    archived_at: i.archived_at,
    shared: (memberCount.get(i.id) ?? 1) > 1,
    // Picking tasks for "today" needs edit rights (enforced by RLS too).
    canPick: canDo(myRole.get(i.id) ?? "viewer", "editContent"),
    rank: i.importance_rank ?? null,
    inFocus: Boolean(i.focus_now) && (!i.focus_until || i.focus_until >= today),
  }));

  const assigneeIds = [
    ...new Set((tasks ?? []).flatMap((t) => (t.assignee_id ? [t.assignee_id] : []))),
  ];
  const { data: profiles } = assigneeIds.length
    ? await supabase.from("profiles").select("id, display_name, email").in("id", assigneeIds)
    : { data: [] };
  const names = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.display_name || p.email]));

  const onList = withPlannedTasks(selections, tasks ?? [], itemLites, profile.id, today);
  const list = buildTodayList(onList, tasks ?? [], itemLites, names, today, profile.timezone);
  const picker = buildPickerTasks(tasks ?? [], itemLites, new Set(onList.map((s) => s.task_id)));

  // In-app alerts (spec §7), only for items I work on (owner/editor).
  const { data: dismissed } = await supabase.from("dismissed_alerts").select("kind, dismissed_at");
  const hidden = new Set(
    (dismissed ?? [])
      .filter(
        (d) =>
          daysBetween(toLocalDate(d.dismissed_at, profile.timezone), today) < ALERT_SNOOZE_DAYS,
      )
      .map((d) => d.kind),
  );
  const mine = items.filter((i) => itemLites.find((l) => l.id === i.id)?.canPick);
  const inTheWorks = mine.filter(isInTheWorks).length;
  const lastDone = lastCompletionByItem(tasks ?? []);
  const allStuck = mine.filter((i) =>
    isStuck(i, lastDone.get(i.id) ?? null, profile.stuck_days, today, profile.timezone),
  );
  const stuck = allStuck
    .filter((i) => !hidden.has(stuckAlertKind(i.id)))
    .map((i) => ({ id: i.id, name: i.name }));
  const active = mine.filter(isActiveItem);
  const withOpenTask = new Set(
    (tasks ?? []).filter((t) => t.status === "open").map((t) => t.item_id),
  );
  const goalNoTask = active.find(
    (i) =>
      i.goal_text &&
      !(i.goal_target !== null && (i.goal_current ?? 0) >= i.goal_target) &&
      !withOpenTask.has(i.id),
  );
  const overdue = buildOverdueTasks(picker, profile.id, today);

  return {
    today,
    timeZone: profile.timezone,
    weekStart: profile.week_start,
    ...list,
    picker,
    overdue,
    currentUserId: profile.id,
    userName: profile.display_name ?? "",
    greeting: greetingFor(minutesNowIn(profile.timezone)),
    nowMinutes: minutesNowIn(profile.timezone),
    streak: streakDays(
      (tasks ?? []).flatMap((t) =>
        t.completed_by === profile.id && t.completed_at ? [t.completed_at] : [],
      ),
      profile.timezone,
      today,
    ),
    alerts: {
      focusCount: inTheWorks > profile.focus_limit && !hidden.has(FOCUS_ALERT) ? inTheWorks : null,
      stuck,
      stuckDays: profile.stuck_days,
    },
    tips: {
      overdueCount: overdue.length,
      activeCount: active.length,
      activeLimit: profile.active_limit,
      hasItems: mine.length > 0,
      goalNoTask: goalNoTask ? { id: goalNoTask.id, name: goalNoTask.name } : null,
      stuck: allStuck[0] ? { id: allStuck[0].id, name: allStuck[0].name } : null,
      hidden: TIP_KINDS.filter((k) => hidden.has(tipAlertKind(k))),
    },
  };
}
