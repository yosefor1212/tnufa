"use server";

import { revalidatePath } from "next/cache";
import { todayIn } from "@/lib/dates";
import { fieldErrors, type FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { parsePlanFields, withoutRemind } from "@/lib/planning";
import { canDo } from "@/lib/permissions";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";

type Result = FormResult & { itemId?: string };

function refresh() {
  revalidatePath("/items");
  revalidatePath("/today");
}

/** New idea with defaults (type idea, stage idea). Stays on the current screen. */
export async function quickAddIdea(rawName: string): Promise<Result> {
  const name = rawName.trim().slice(0, 120);
  if (!name) return { fieldErrors: { "quick-title": he.forms.required(he.quickAdd.ideaLabel) } };
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("items")
    .insert({ owner_id: profile.id, name, type: "idea" })
    .select("id")
    .single();
  if (error || !data) return { error: he.common.genericError };
  refresh();
  return { itemId: data.id };
}

/** A task with the optional planning fields of the sheet (urgency, day, hour, duration). */
export async function quickAddTask(itemId: string, fd: FormData): Promise<Result> {
  const title = String(fd.get("title") ?? "")
    .trim()
    .slice(0, 200);
  const missing = fieldErrors({
    "quick-item": /^[0-9a-f-]{36}$/i.test(itemId) ? null : he.forms.required(he.quickAdd.itemLabel),
    "quick-title": title ? null : he.forms.required(he.quickAdd.taskLabel),
  });
  if (Object.keys(missing).length) return { fieldErrors: missing };
  const plan = parsePlanFields(fd);
  if ("error" in plan) return { error: plan.error };
  const supabase = await createClient();
  const base = { item_id: itemId, title };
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
  if (error || !data?.length) {
    return {
      error: error?.code === "42501" ? he.tasks.errors.noPermission : he.common.genericError,
    };
  }
  refresh();
  revalidatePath(`/items/${itemId}`);
  return { itemId };
}

export type TaskTarget = {
  items: { id: string; name: string }[];
  /** For the "when" quick choices, in my time zone. */
  today: string;
  weekStart: number;
};

/** Items I can add tasks to (owner/editor, not archived), for the task tab. */
export async function listEditableItems(): Promise<TaskTarget> {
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
  return {
    items: (items ?? []).filter((i) => editable.has(i.id)),
    today: todayIn(profile.timezone),
    weekStart: profile.week_start,
  };
}
