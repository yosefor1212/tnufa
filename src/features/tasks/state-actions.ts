"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { parseWaitingReason, type TaskState } from "@/lib/planning";
import { isMissingColumn, isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import type { TaskRow } from "@/types/database";
import type { TaskActionResult } from "./types";

const UUID = /^[0-9a-f-]{36}$/i;
const MAX_NOTE = 300;

type DbError = { code?: string } | null;

/** The database doesn't know the column, table or enum value yet (migration 0034 hasn't run). */
function notReady(error: DbError) {
  return isMissingColumn(error) || isMissingTable(error) || error?.code === "22P02";
}

function refresh(itemId?: string | null) {
  revalidatePath("/today");
  revalidatePath("/items");
  if (itemId) revalidatePath(`/items/${itemId}`);
  revalidatePath("/reports");
}

/**
 * Sets the work state of an open task: todo / doing / waiting (+ reason and note) / cancelled.
 * Finishing a task stays in setTaskDone. A database trigger clears what no longer applies.
 */
export async function setTaskState(
  taskId: string,
  state: Exclude<TaskState, "done">,
  fd?: FormData,
): Promise<TaskActionResult> {
  if (!UUID.test(taskId)) return { error: he.common.genericError };
  const patch: Partial<TaskRow> = {
    status: state === "cancelled" ? "cancelled" : "open",
    work_state: state === "doing" || state === "waiting" ? state : null,
    waiting_reason: null,
    waiting_note: null,
  };
  if (state === "waiting") {
    patch.waiting_reason = parseWaitingReason(fd?.get("waiting_reason"));
    const note = String(fd?.get("waiting_note") ?? "")
      .trim()
      .slice(0, MAX_NOTE);
    patch.waiting_note = note || null;
    if (!patch.waiting_reason) return { error: he.common.genericError };
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update(patch)
    .eq("id", taskId)
    .select("item_id");
  if (notReady(error)) return { error: he.stage2.states.unavailable };
  if (error || !data?.length) return { error: he.tasks.errors.noPermission };
  refresh(data[0]?.item_id);
  return { success: he.stage2.states.updated };
}

/** Replaces the tasks this task depends on (same item only; the database rejects cycles). */
export async function setTaskDependencies(
  taskId: string,
  dependsOn: string[],
): Promise<TaskActionResult> {
  if (!UUID.test(taskId) || dependsOn.some((id) => !UUID.test(id))) {
    return { error: he.common.genericError };
  }
  const supabase = await createClient();
  const { data: task } = await supabase.from("tasks").select("item_id").eq("id", taskId).single();
  if (!task) return { error: he.tasks.errors.noPermission };
  const removed = await supabase.from("task_dependencies").delete().eq("task_id", taskId);
  if (notReady(removed.error)) return { error: he.stage2.states.unavailable };
  if (removed.error) return { error: he.tasks.errors.noPermission };
  const unique = [...new Set(dependsOn)].filter((id) => id !== taskId);
  if (unique.length) {
    const { error } = await supabase
      .from("task_dependencies")
      .insert(unique.map((depends_on_id) => ({ task_id: taskId, depends_on_id })));
    if (error) return { error: he.stage2.deps.cycle };
  }
  refresh(task.item_id);
  return { success: he.stage2.deps.saved };
}
