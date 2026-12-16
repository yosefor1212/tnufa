"use server";

import { revalidatePath } from "next/cache";
import { isLocalDate, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { parsePlanFields, parseRecurrence, parseTaskKind, withoutRemind } from "@/lib/planning";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import { createNextOccurrence, removeNextOccurrence, repeatFields } from "./recurring";
import type { TaskActionResult } from "./types";

const MAX_TITLE = 200;
const UUID = /^[0-9a-f-]{36}$/i;

function refresh(itemId?: string | null) {
  revalidatePath("/today");
  revalidatePath("/items");
  if (itemId) revalidatePath(`/items/${itemId}`);
}

type DbError = { code?: string } | null;

/** RLS denies by returning zero rows (or 42501). Anything else is unexpected. */
function outcome(error: DbError, rows: unknown[] | null): TaskActionResult | null {
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !rows?.length) return { error: he.tasks.errors.noPermission };
  return null;
}

/** The kind (11b) goes in its own update, so a database without it (before 0023) still saves the rest. */
async function saveKind(taskId: string, fd: FormData, isNew: boolean) {
  if (!fd.has("kind")) return;
  const kind = parseTaskKind(fd.get("kind"));
  if (isNew && kind === "task") return;
  const supabase = await createClient();
  await supabase.from("tasks").update({ kind }).eq("id", taskId);
}

/** 18: the chosen project (a database trigger checks it belongs to the task's item). */
function projectField(fd: FormData): { project_id?: string } {
  const id = String(fd.get("project_id") ?? "");
  return /^[0-9a-f-]{36}$/i.test(id) ? { project_id: id } : {};
}

export async function addTask(
  itemId: string,
  _prev: TaskActionResult,
  fd: FormData,
): Promise<TaskActionResult> {
  const title = String(fd.get("title") ?? "")
    .trim()
    .slice(0, MAX_TITLE);
  if (!title) return { fieldErrors: { "new-task": he.forms.required(he.tasks.titleLabel) } };
  const due = String(fd.get("due_on") ?? "").trim();
  if (due && !isLocalDate(due)) {
    return { fieldErrors: { "new-task-due": he.forms.invalidDate(he.tasks.dueLabel) } };
  }
  const plan = parsePlanFields(fd);
  if ("error" in plan) return { error: plan.error };
  const profile = await requireProfile();
  const repeat = repeatFields(fd, "new", title, plan.fields, todayIn(profile.timezone));
  if ("error" in repeat) return { fieldErrors: { [repeat.field]: repeat.error } };
  const supabase = await createClient();
  const base = { item_id: itemId, title, due_on: due || null, ...projectField(fd) };
  if (repeat.rule) {
    // A repeating task must keep its rule: no silent fallback without it.
    const { data, error } = await supabase
      .from("tasks")
      .insert({ ...base, ...plan.fields, ...repeat.columns })
      .select("id");
    if (isMissingColumn(error)) return { error: he.planning.recurrence.notReady };
    const failed = outcome(error, data);
    if (failed) return failed;
    await saveKind(data![0].id, fd, true);
    refresh(itemId);
    return { success: he.common.saved };
  }
  // Before migrations 0014 / 0013 run: save without the reminder, then without planning.
  const { data, error } = await withColumnFallback([
    () =>
      supabase
        .from("tasks")
        .insert({ ...base, ...plan.fields })
        .select("id"),
    () =>
      supabase
        .from("tasks")
        .insert({ ...base, ...withoutRemind(plan.fields) })
        .select("id"),
    () => supabase.from("tasks").insert(base).select("id"),
  ]);
  const failed = outcome(error, data);
  if (failed) return failed;
  await saveKind(data![0].id, fd, true);
  refresh(itemId);
  return { success: he.common.saved };
}

/** The edit form: title, due date and the optional planning fields, in one update. */
export async function updateTask(taskId: string, fd: FormData): Promise<TaskActionResult> {
  const title = String(fd.get("title") ?? "")
    .trim()
    .slice(0, MAX_TITLE);
  if (!title) {
    return { fieldErrors: { [`task-title-${taskId}`]: he.forms.required(he.tasks.titleLabel) } };
  }
  const due = String(fd.get("due_on") ?? "").trim();
  if (due && !isLocalDate(due)) {
    return { fieldErrors: { [`due-${taskId}`]: he.forms.invalidDate(he.tasks.dueLabel) } };
  }
  const plan = parsePlanFields(fd);
  if ("error" in plan) return { error: plan.error };
  const supabase = await createClient();
  const base: Record<string, unknown> = { title, due_on: due || null, ...projectField(fd) };
  // Repeat (11a): "only this" leaves the rule; "this and all that follow" (or a new rule) replaces it.
  const { data: current } = await supabase.from("tasks").select("*").eq("id", taskId).maybeSingle();
  const existing = parseRecurrence(current?.recurrence);
  const following = !existing || fd.get("repeat_scope") === "following";
  if (following && (existing || fd.get("repeat"))) {
    const profile = await requireProfile();
    const repeat = repeatFields(fd, taskId, title, plan.fields, todayIn(profile.timezone));
    if ("error" in repeat) return { fieldErrors: { [repeat.field]: repeat.error } };
    if (repeat.rule) {
      Object.assign(base, plan.fields, repeat.columns, {
        series_id: current?.series_id ?? repeat.columns.series_id,
      });
    } else Object.assign(base, { recurrence: null, series_id: null });
  }
  const update = (values: object) =>
    supabase.from("tasks").update(values).eq("id", taskId).select("item_id");
  const { data, error } = await withColumnFallback([
    () => update({ ...base, ...plan.fields }),
    () => update({ ...base, ...withoutRemind(plan.fields) }),
    () => update(base),
  ]);
  const failed = outcome(error, data);
  if (failed) return failed;
  await saveKind(taskId, fd, false);
  refresh(data?.[0]?.item_id);
  revalidatePath("/reports");
  return { success: he.common.saved };
}

/** Completion time and "who completed" are set by a database trigger, not here. */
export async function setTaskDone(taskId: string, done: boolean): Promise<TaskActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ status: done ? "done" : "open" })
    .eq("id", taskId)
    .select("*");
  const failed = outcome(error, data);
  if (failed) return failed;
  const task = data?.[0];
  if (task?.recurrence) {
    if (done) await createNextOccurrence(supabase, task, (await requireProfile()).timezone);
    else await removeNextOccurrence(supabase, taskId);
  }
  refresh(task?.item_id);
  return undefined;
}

/** null = no assignee. The DB checks the assignee is a participant of the item. */
export async function setTaskAssignee(
  taskId: string,
  userId: string | null,
): Promise<TaskActionResult> {
  if (userId !== null && !UUID.test(userId)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ assignee_id: userId })
    .eq("id", taskId)
    .select("item_id");
  const failed = outcome(error, data);
  if (failed) return failed;
  refresh(data?.[0]?.item_id);
  return undefined;
}

export async function deleteTask(taskId: string): Promise<TaskActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tasks").delete().eq("id", taskId).select("item_id");
  const failed = outcome(error, data);
  if (failed) return failed;
  refresh(data?.[0]?.item_id);
  return undefined;
}

/** taskId null clears the next step. The DB checks the task belongs to the item. */
export async function setNextTask(
  itemId: string,
  taskId: string | null,
): Promise<TaskActionResult> {
  if (taskId !== null && !UUID.test(taskId)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .update({ next_task_id: taskId })
    .eq("id", itemId)
    .select("id");
  const failed = outcome(error, data);
  if (failed) return failed;
  refresh(itemId);
  return undefined;
}

/** Adds tasks to my personal "today" list, dated today in my time zone. Already-added ones are skipped. */
export async function addToToday(taskIds: string[]): Promise<TaskActionResult> {
  const ids = [...new Set(taskIds)].filter((id) => UUID.test(id)).slice(0, 200);
  if (!ids.length) return undefined;
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("today_selections")
    .select("task_id")
    .eq("user_id", profile.id)
    .is("removed_at", null)
    .in("task_id", ids);
  const already = new Set((existing ?? []).map((s) => s.task_id));
  const selectedOn = todayIn(profile.timezone);
  const rows = ids
    .filter((id) => !already.has(id))
    .map((task_id) => ({ task_id, selected_on: selectedOn }));

  if (rows.length) {
    const { error } = await supabase.from("today_selections").insert(rows);
    // 23505: added a moment ago in another tab. That's fine.
    if (error && error.code !== "23505") {
      return {
        error: error.code === "42501" ? he.tasks.errors.noPermission : he.common.genericError,
      };
    }
  }
  revalidatePath("/today");
  revalidatePath("/items/[id]", "page");
  return undefined;
}

/** Takes a task off my "today" list. The task itself is untouched. */
export async function removeFromToday(taskId: string): Promise<TaskActionResult> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("today_selections")
    .update({ removed_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .eq("task_id", taskId)
    .is("removed_at", null);
  if (error) return { error: he.common.genericError };
  // A task planned for today (or earlier) is on the list by its day: taking it off clears the plan.
  await supabase
    .from("tasks")
    .update({ scheduled_on: null, scheduled_at: null })
    .eq("id", taskId)
    .lte("scheduled_on", todayIn(profile.timezone));
  revalidatePath("/today");
  revalidatePath("/items/[id]", "page");
  return undefined;
}
