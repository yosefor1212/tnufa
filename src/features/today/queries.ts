import "server-only";
import { todayIn } from "@/lib/dates";
import { canDo } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { buildPickerTasks, buildTodayList, type ItemLite } from "./logic";
import type { MemberRole } from "@/types/database";
import type { TodayData } from "./types";

/** My "today" list plus the open tasks I can add to it. */
export async function getTodayData(): Promise<TodayData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);

  // RLS returns only items I'm a member of; tasks only of those items.
  const [{ data: selections, error: selError }, { data: items, error: itemsError }] =
    await Promise.all([
      supabase
        .from("today_selections")
        .select("task_id, selected_on")
        .eq("user_id", profile.id)
        .is("removed_at", null),
      supabase.from("items").select("id, name, archived_at").is("archived_at", null),
    ]);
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
    ...i,
    shared: (memberCount.get(i.id) ?? 1) > 1,
    // Picking tasks for "today" needs edit rights (enforced by RLS too).
    canPick: canDo(myRole.get(i.id) ?? "viewer", "editContent"),
  }));

  const assigneeIds = [
    ...new Set((tasks ?? []).flatMap((t) => (t.assignee_id ? [t.assignee_id] : []))),
  ];
  const { data: profiles } = assigneeIds.length
    ? await supabase.from("profiles").select("id, display_name, email").in("id", assigneeIds)
    : { data: [] };
  const names = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.display_name || p.email]));

  const list = buildTodayList(selections, tasks ?? [], itemLites, names, today, profile.timezone);
  const picker = buildPickerTasks(
    tasks ?? [],
    itemLites,
    new Set(selections.map((s) => s.task_id)),
  );
  return { today, timeZone: profile.timezone, ...list, picker, currentUserId: profile.id };
}
