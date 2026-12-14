import "server-only";
import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { toCsv } from "@/lib/csv";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { describeEvent, type HistoryContext } from "@/features/items";
import type { ItemEventRow, ItemRow, MemberRole, TaskRow } from "@/types/database";

type AllData = {
  timeZone: string;
  profileName: string;
  ctx: HistoryContext;
  items: (ItemRow & { my_role: MemberRole })[];
  tasks: TaskRow[];
  events: ItemEventRow[];
  json: unknown;
};

/** Everything I can see: all my items (including shared and archived), their tasks and history. */
async function loadAllData(): Promise<AllData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: items, error } = await supabase.from("items").select("*").order("created_at");
  if (error) throw error;
  const ids = items.map((i) => i.id);
  const [{ data: members }, { data: tasks }, { data: events }, { data: selections }] =
    await Promise.all([
      ids.length
        ? supabase.from("item_members").select("item_id, user_id, role").in("item_id", ids)
        : Promise.resolve({ data: [] }),
      ids.length
        ? supabase.from("tasks").select("*").in("item_id", ids).order("created_at")
        : Promise.resolve({ data: [] }),
      ids.length
        ? supabase
            .from("item_events")
            .select("*")
            .in("item_id", ids)
            .order("created_at")
            .limit(50_000)
        : Promise.resolve({ data: [] }),
      supabase.from("today_selections").select("task_id, selected_on, removed_at, created_at"),
    ]);
  const userIds = [...new Set((members ?? []).map((m) => m.user_id))];
  const { data: profiles } = userIds.length
    ? await supabase.from("profiles").select("id, display_name, email").in("id", userIds)
    : { data: [] };
  const names = Object.fromEntries((profiles ?? []).map((p) => [p.id, p.display_name || p.email]));
  const myRole = new Map(
    (members ?? []).filter((m) => m.user_id === profile.id).map((m) => [m.item_id, m.role]),
  );
  const withRole = items.map((i) => ({
    ...i,
    my_role: myRole.get(i.id) ?? ("viewer" as MemberRole),
  }));
  const taskTitles = Object.fromEntries((tasks ?? []).map((t) => [t.id, t.title]));
  const ctx: HistoryContext = { names, taskTitles, currentUserId: profile.id };

  const json = {
    exported_at: new Date().toISOString(),
    profile: {
      display_name: profile.display_name,
      email: profile.email,
      timezone: profile.timezone,
      week_start: profile.week_start,
      focus_limit: profile.focus_limit,
      stuck_days: profile.stuck_days,
    },
    items: withRole.map((item) => ({
      ...item,
      members: (members ?? [])
        .filter((m) => m.item_id === item.id)
        .map((m) => ({ name: names[m.user_id] ?? null, role: m.role })),
      tasks: (tasks ?? []).filter((t) => t.item_id === item.id),
      history: (events ?? []).filter((e) => e.item_id === item.id),
    })),
    today_selections: selections ?? [],
  };
  return {
    timeZone: profile.timezone,
    profileName: profile.display_name,
    ctx,
    items: withRole,
    tasks: tasks ?? [],
    events: events ?? [],
    json,
  };
}

export type ExportFile = "json" | "items" | "tasks" | "history";

/** Builds one export file. Returns the body, content type and file name. */
export async function buildExport(
  file: ExportFile,
): Promise<{ body: string; type: "json" | "csv"; fileName: string }> {
  const d = await loadAllData();
  const c = he.export.cols;
  const f = he.export.files;
  const when = (v: string | null) => (v ? formatDateTime(v, d.timeZone) : "");
  const itemName = new Map(d.items.map((i) => [i.id, i.name]));
  const person = (id: string | null) =>
    id
      ? id === d.ctx.currentUserId
        ? d.profileName
        : (d.ctx.names[id] ?? he.items.formerMember)
      : "";

  switch (file) {
    case "json":
      return { body: JSON.stringify(d.json, null, 2), type: "json", fileName: f.json };
    case "items":
      return {
        type: "csv",
        fileName: f.items,
        body: toCsv(
          [
            c.name,
            c.type,
            c.stage,
            c.paused,
            c.description,
            c.notes,
            c.nextStep,
            c.myRole,
            c.archivedAt,
            c.createdAt,
            c.updatedAt,
          ],
          d.items.map((i) => [
            i.name,
            he.items.types[i.type],
            he.items.stages[i.stage],
            i.is_paused ? he.export.yes : he.export.no,
            i.description,
            i.notes,
            i.next_task_id ? (d.ctx.taskTitles[i.next_task_id] ?? "") : "",
            he.members.roles[i.my_role],
            when(i.archived_at),
            when(i.created_at),
            when(i.updated_at),
          ]),
        ),
      };
    case "tasks":
      return {
        type: "csv",
        fileName: f.tasks,
        body: toCsv(
          [c.task, c.item, c.status, c.assignee, c.completedAt, c.completedBy, c.createdAt],
          d.tasks.map((t) => [
            t.title,
            itemName.get(t.item_id) ?? "",
            t.status === "done" ? he.export.statusDone : he.export.statusOpen,
            person(t.assignee_id),
            when(t.completed_at),
            person(t.completed_by),
            when(t.created_at),
          ]),
        ),
      };
    case "history":
      return {
        type: "csv",
        fileName: f.history,
        body: toCsv(
          [c.when, c.item, c.action, c.who],
          d.events.map((e) => [
            when(e.created_at),
            itemName.get(e.item_id) ?? "",
            describeEvent(e, d.ctx),
            person(e.user_id),
          ]),
        ),
      };
  }
}
