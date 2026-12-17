import "server-only";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/dates";
import { requireProfile } from "@/features/auth";
import { goalStatus } from "./goals";
import { parkingStatus } from "./parking";
import { isInFocus, sortByImportance } from "./importance";
import { isStuck, lastCompletionByItem } from "./stuck";
import type { ItemDetail, ItemListEntry, MemberInfo, ParkingInfo } from "./types";

type TaskLite = {
  id: string;
  item_id: string;
  title: string;
  status: "open" | "done" | "cancelled";
  completed_at: string | null;
};

function countTasks(tasks: TaskLite[]) {
  const byItem = new Map<string, { done: number; total: number }>();
  for (const t of tasks) {
    const c = byItem.get(t.item_id) ?? { done: 0, total: 0 };
    c.total += 1;
    if (t.status === "done") c.done += 1;
    byItem.set(t.item_id, c);
  }
  return byItem;
}

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Active items (not parked, paused or archived) that the user owns or edits. */
export async function countActiveItems(supabase: Supabase, userId: string): Promise<number> {
  const { data: mine } = await supabase
    .from("item_members")
    .select("item_id")
    .eq("user_id", userId)
    .in("role", ["owner", "editor"]);
  const ids = (mine ?? []).map((m) => m.item_id);
  if (!ids.length) return 0;
  const { count } = await supabase
    .from("items")
    .select("id", { count: "exact", head: true })
    .in("id", ids)
    .eq("parked", false)
    .eq("is_paused", false)
    .is("archived_at", null);
  return count ?? 0;
}

/** Parking details for a parked item. The waiting rules are the owner's settings. */
async function parkingInfo(
  supabase: Supabase,
  item: ItemDetail["item"],
  profile: ItemDetail["profile"],
): Promise<ParkingInfo | null> {
  if (!item.parked || item.archived_at) return null;
  const { data: owner } =
    item.owner_id === profile.id
      ? { data: profile }
      : await supabase
          .from("profiles")
          .select("parking_days, parking_score_unlock")
          .eq("id", item.owner_id)
          .maybeSingle();
  return {
    status: parkingStatus(item, owner ?? profile),
    activeCount: await countActiveItems(supabase, profile.id),
    activeLimit: profile.active_limit,
  };
}

/** Items the user is a member of (RLS filters the rest). Archived ones only when asked. */
export async function listItems(archived: boolean): Promise<ItemListEntry[]> {
  const profile = await requireProfile();
  const supabase = await createClient();

  let query = supabase.from("items").select("*").order("updated_at", { ascending: false });
  query = archived ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  const { data: items, error } = await query;
  if (error) throw error;
  if (!items.length) return [];

  const ids = items.map((i) => i.id);
  const [{ data: members }, { data: tasks }] = await Promise.all([
    supabase.from("item_members").select("item_id, user_id, role").in("item_id", ids),
    supabase.from("tasks").select("id, item_id, title, status, completed_at").in("item_id", ids),
  ]);

  const memberCount = new Map<string, number>();
  const myRole = new Map<string, ItemListEntry["role"]>();
  for (const m of members ?? []) {
    memberCount.set(m.item_id, (memberCount.get(m.item_id) ?? 0) + 1);
    if (m.user_id === profile.id) myRole.set(m.item_id, m.role);
  }
  const counts = countTasks(tasks ?? []);
  const lastDone = lastCompletionByItem(tasks ?? []);
  const today = todayIn(profile.timezone);
  const openTitles = new Map(
    (tasks ?? []).filter((t) => t.status === "open").map((t) => [t.id, t.title]),
  );

  const rows: ItemListEntry[] = items.map((item) => ({
    item,
    inFocus: isInFocus(item, today),
    role: myRole.get(item.id) ?? "viewer",
    isShared: (memberCount.get(item.id) ?? 1) > 1,
    doneCount: counts.get(item.id)?.done ?? 0,
    totalCount: counts.get(item.id)?.total ?? 0,
    nextTaskTitle: item.next_task_id ? (openTitles.get(item.next_task_id) ?? null) : null,
    isStuck: isStuck(
      item,
      lastDone.get(item.id) ?? null,
      profile.stuck_days,
      today,
      profile.timezone,
    ),
    stuckDays: profile.stuck_days,
    goal: goalStatus(item, today),
  }));
  return archived ? rows : sortByImportance(rows, today);
}

/** Everything the item page needs, or null when it doesn't exist / no access. */
/** The item's name, for the browser tab (17א). Null when it's not mine to see. */
export async function getItemName(itemId: string): Promise<string | null> {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("items").select("name").eq("id", itemId).maybeSingle();
  return data?.name ?? null;
}

export async function getItemDetail(itemId: string): Promise<ItemDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(itemId)) return null;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: item } = await supabase.from("items").select("*").eq("id", itemId).maybeSingle();
  if (!item) return null;

  const [{ data: memberRows }, { data: events }, { data: tasks }, { data: projectRows }] =
    await Promise.all([
      supabase.from("item_members").select("user_id, role").eq("item_id", itemId),
      supabase
        .from("item_events")
        .select("*")
        .eq("item_id", itemId)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("tasks").select("*").eq("item_id", itemId).order("created_at"),
      supabase
        .from("projects")
        .select("*")
        .eq("item_id", itemId)
        .order("position")
        .order("created_at"),
    ]);
  const taskIds = (tasks ?? []).map((t) => t.id);
  const { data: selections } = taskIds.length
    ? await supabase
        .from("today_selections")
        .select("task_id")
        .eq("user_id", profile.id)
        .is("removed_at", null)
        .in("task_id", taskIds)
    : { data: [] };

  const { data: depRows, error: depError } = taskIds.length
    ? await supabase
        .from("task_dependencies")
        .select("task_id, depends_on_id")
        .in("task_id", taskIds)
    : { data: [], error: null };
  const dependencies = depError ? [] : (depRows ?? []);

  const projectIds = (projectRows ?? []).map((p) => p.id);
  const [goalsRes, milestonesRes, financeRes, documentsRes, projectMembersRes, storageRes] =
    await Promise.all([
      supabase
        .from("item_goals")
        .select("*")
        .eq("item_id", itemId)
        .order("position")
        .order("created_at"),
      supabase.from("item_milestones").select("*").eq("item_id", itemId),
      supabase
        .from("item_finance_entries")
        .select("*")
        .eq("item_id", itemId)
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("item_documents")
        .select("*")
        .eq("item_id", itemId)
        .order("created_at", { ascending: false }),
      supabase.from("project_members").select("project_id, user_id").in("project_id", projectIds),
      // Before migration 0044 the function is missing: no usage line is shown.
      supabase.rpc("item_storage", { p_item: itemId }),
    ]);

  const userIds = (memberRows ?? []).map((m) => m.user_id);
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, display_name, email").in("id", userIds)
    : { data: [] };
  const nameOf = new Map((profiles ?? []).map((p) => [p.id, p.display_name || p.email]));
  const emailOf = new Map((profiles ?? []).map((p) => [p.id, p.email]));

  // Before migration 0045 the column is missing: the query errors and nobody has an area.
  const { data: areaRows } = await supabase
    .from("item_members")
    .select("user_id, responsibility")
    .eq("item_id", itemId);
  const areaOf = new Map((areaRows ?? []).map((r) => [r.user_id, r.responsibility ?? ""]));

  const members: MemberInfo[] = (memberRows ?? []).map((m) => ({
    userId: m.user_id,
    role: m.role,
    displayName: nameOf.get(m.user_id) ?? "",
    email: emailOf.get(m.user_id) ?? "",
    responsibility: areaOf.get(m.user_id) ?? "",
  }));
  const role = members.find((m) => m.userId === profile.id)?.role ?? "viewer";
  const taskTitles = Object.fromEntries((tasks ?? []).map((t) => [t.id, t.title]));
  const counts = countTasks(tasks ?? []).get(itemId);

  return {
    item,
    role,
    currentUserId: profile.id,
    members,
    events: events ?? [],
    taskTitles,
    tasks: tasks ?? [],
    todayTaskIds: (selections ?? []).map((s) => s.task_id),
    doneCount: counts?.done ?? 0,
    totalCount: counts?.total ?? 0,
    isStuck: isStuck(
      item,
      lastCompletionByItem(tasks ?? []).get(item.id) ?? null,
      profile.stuck_days,
      todayIn(profile.timezone),
      profile.timezone,
    ),
    profile,
    parking: await parkingInfo(supabase, item, profile),
    inFocus: isInFocus(item, todayIn(profile.timezone)),
    projects: projectRows ?? [],
    projectMembers: projectMembersRes.error ? [] : (projectMembersRes.data ?? []),
    dependencies,
    extraGoals: goalsRes.error ? [] : (goalsRes.data ?? []),
    milestones: milestonesRes.error ? [] : (milestonesRes.data ?? []),
    finance: financeRes.error ? [] : (financeRes.data ?? []),
    documents: documentsRes.error ? [] : (documentsRes.data ?? []),
    storage:
      storageRes.error || !storageRes.data?.[0]
        ? null
        : { used: Number(storageRes.data[0].used), limit: Number(storageRes.data[0].limit) },
  };
}
