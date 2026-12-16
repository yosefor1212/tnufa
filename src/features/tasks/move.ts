"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { canDo } from "@/lib/permissions";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { TaskActionResult } from "./types";

const UUID = /^[0-9a-f-]{36}$/i;

/** Items I may add tasks to (not archived), newest first: where a task can move to. */
export async function listMoveTargets(): Promise<{ id: string; name: string }[]> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const [{ data: items }, { data: roles }] = await Promise.all([
    supabase
      .from("items")
      .select("id, name")
      .is("archived_at", null)
      .order("updated_at", { ascending: false }),
    supabase.from("item_members").select("item_id, role").eq("user_id", profile.id),
  ]);
  const editable = new Set(
    (roles ?? []).filter((r) => canDo(r.role, "editContent")).map((r) => r.item_id),
  );
  return (items ?? []).filter((i) => editable.has(i.id));
}

/**
 * "העברה לפריט" (17ו). The database never lets a task change its item (tasks_before_write), so
 * the task is made again in the other item, with everything but who it is assigned to (the new
 * item may not have them), and the old one is deleted. On my today list it stays on it.
 * History: "נמחקה" in the old item, "נוספה" in the new one.
 */
export async function moveTaskToItem(taskId: string, itemId: string): Promise<TaskActionResult> {
  if (!UUID.test(taskId) || !UUID.test(itemId)) return { error: he.common.genericError };
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: task } = await supabase.from("tasks").select("*").eq("id", taskId).maybeSingle();
  if (!task) return { error: he.tasks.errors.noPermission };
  if (task.item_id === itemId) return undefined;

  const copy = {
    item_id: itemId,
    title: task.title,
    due_on: task.due_on,
    urgency: task.urgency,
    scheduled_on: task.scheduled_on,
    scheduled_at: task.scheduled_at,
    duration_min: task.duration_min,
    remind: task.remind,
    remind_user_id: task.remind ? profile.id : null,
    ...(task.recurrence !== undefined ? { recurrence: task.recurrence } : {}),
    ...(task.kind !== undefined ? { kind: task.kind } : {}),
    ...(task.checklist !== undefined ? { checklist: task.checklist } : {}),
  };
  const { data: made, error } = await supabase.from("tasks").insert(copy).select("id").single();
  if (error || !made) {
    return {
      error: error?.code === "42501" ? he.tasks.errors.noPermission : he.common.genericError,
    };
  }

  const { data: selection } = await supabase
    .from("today_selections")
    .select("selected_on")
    .eq("user_id", profile.id)
    .eq("task_id", taskId)
    .is("removed_at", null)
    .maybeSingle();
  if (selection) {
    await supabase
      .from("today_selections")
      .insert({ task_id: made.id, selected_on: selection.selected_on });
  }

  const { data: gone } = await supabase.from("tasks").delete().eq("id", taskId).select("id");
  if (!gone?.length) {
    // Not allowed to delete the original: take the copy back, nothing moved.
    await supabase.from("tasks").delete().eq("id", made.id);
    return { error: he.tasks.errors.noPermission };
  }
  revalidatePath("/today");
  revalidatePath("/calendar");
  revalidatePath(`/items/${task.item_id}`);
  revalidatePath(`/items/${itemId}`);
  return undefined;
}
