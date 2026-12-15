"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import {
  MAX_CHECKLIST_TITLE,
  parseChecklist,
  type ChecklistEntry,
  type ChecklistOp,
} from "@/lib/planning";
import { createClient } from "@/lib/supabase/server";

export type ChecklistResult = { entries?: ChecklistEntry[]; error?: string };

const UUID = /^[0-9a-f-]{36}$/i;
const ENTRY_ID = /^[0-9a-z-]{1,40}$/i;

/** One change to a task's checklist (12ב), done atomically in the database. */
export async function editChecklist(
  taskId: string,
  itemId: string,
  change: ChecklistOp,
): Promise<ChecklistResult> {
  const c = he.planning.checklist;
  if (!UUID.test(taskId) || !UUID.test(itemId)) return { error: he.common.genericError };
  const title = "title" in change ? change.title.trim() : undefined;
  if (title !== undefined && (!title || title.length > MAX_CHECKLIST_TITLE)) {
    return { error: c.errors.title };
  }
  if ("id" in change && !ENTRY_ID.test(change.id)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("edit_task_checklist", {
    p_task: taskId,
    p_op: change.op,
    p_id: "id" in change ? change.id : undefined,
    p_title: title,
    p_done: change.op === "toggle" ? change.done : undefined,
  });
  if (error) {
    // Before migration 0026: no function (PGRST202 / 42883). Over the limit: 23514.
    if (error.code === "PGRST202" || error.code === "42883") return { error: c.notReady };
    if (error.code === "23514") return { error: c.full };
    return { error: he.common.genericError };
  }
  if (data === null) return { error: he.tasks.errors.noPermission };
  revalidatePath(`/items/${itemId}`);
  revalidatePath("/today");
  return { entries: parseChecklist(data) ?? [] };
}
