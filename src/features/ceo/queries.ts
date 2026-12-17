import "server-only";
import { todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { listItems } from "@/features/items";
import { buildCeo, type CeoData } from "./logic";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** The CEO screen's data: my active items with their open, late, waiting and blocked tasks. */
export async function getCeoData(): Promise<CeoData> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const entries = await listItems(false);
  const ids = entries.map((e) => e.item.id);
  const [tasksRes, milestonesRes] = ids.length
    ? await Promise.all([
        supabase
          .from("tasks")
          .select(
            "id, item_id, title, status, due_on, completed_at, work_state, waiting_reason, waiting_note",
          )
          .in("item_id", ids),
        supabase.from("item_milestones").select("*").in("item_id", ids),
      ])
    : [{ data: [] }, { data: [] }];
  const taskIds = (tasksRes.data ?? []).map((t) => t.id);
  const depsRes = taskIds.length
    ? await supabase
        .from("task_dependencies")
        .select("task_id, depends_on_id")
        .in("task_id", taskIds)
    : { data: [], error: null };
  // Columns/tables of later migrations may be missing: fall back to the basics.
  const basic = (tasksRes as { error?: unknown }).error
    ? await supabase
        .from("tasks")
        .select("id, item_id, title, status, due_on, completed_at")
        .in("item_id", ids)
    : null;
  return buildCeo({
    items: entries.map((e) => ({
      item: e.item,
      isStuck: e.isStuck,
      inFocus: Boolean(e.inFocus),
      goalPercent: e.goal?.percent ?? null,
    })),
    tasks: (basic ? basic.data : tasksRes.data) ?? [],
    links: "error" in depsRes && depsRes.error ? [] : (depsRes.data ?? []),
    milestones: (milestonesRes as { error?: unknown }).error ? [] : (milestonesRes.data ?? []),
    today: todayIn(profile.timezone),
    weekAgo: new Date(Date.now() - WEEK_MS).toISOString(),
  });
}
