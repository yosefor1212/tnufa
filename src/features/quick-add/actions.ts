"use server";

import { revalidatePath } from "next/cache";
import { todayIn } from "@/lib/dates";
import { fieldErrors, type FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { parsePlanFields, parseTaskText, withoutRemind } from "@/lib/planning";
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
  let title = String(fd.get("title") ?? "").trim();
  // 12א: "מחר ב־17:00 ... דחוף" fills the planning fields the user left empty.
  const free = fd.get("smart") === "1" ? await applyFreeText(fd, title) : null;
  if (free) title = free.title;
  title = title.slice(0, 200);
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
  if (free?.kind && free.kind !== "task") {
    // Before migration 0023 the column is missing and the update fails quietly.
    await supabase.from("tasks").update({ kind: free.kind }).eq("id", data[0].id);
  }
  refresh();
  revalidatePath(`/items/${itemId}`);
  return { itemId };
}

/** Fills empty plan fields from the text; explicit choices in the form win. */
async function applyFreeText(fd: FormData, raw: string) {
  const profile = await requireProfile();
  const parsed = parseTaskText(raw, { today: todayIn(profile.timezone) });
  const fill = (name: string, value: string | number | null) => {
    if (value !== null && !String(fd.get(name) ?? "").trim()) fd.set(name, String(value));
  };
  fill("urgency", parsed.urgency);
  fill("scheduled_on", parsed.scheduled_on);
  // An hour typed in the text only fits the day typed in the text (or no chosen day).
  if (fd.get("scheduled_on") === parsed.scheduled_on) fill("scheduled_at", parsed.scheduled_at);
  fill("duration_min", parsed.duration_min);
  return { title: parsed.title, kind: parsed.kind };
}

export type TaskTarget = {
  items: { id: string; name: string }[];
  /** For the "when" quick choices, in my time zone. */
  today: string;
  weekStart: number;
  /** My personal "כללי" item (17ב), created on first use. Null before migration 0031. */
  generalId: string | null;
};

/** Items I can add tasks to (owner/editor, not archived), for the task tab. */
export async function listEditableItems(): Promise<TaskTarget> {
  const profile = await requireProfile();
  const supabase = await createClient();
  // Before migration 0031 the function is missing: no general item, the rest works as before.
  const { data: generalId, error: generalError } = await supabase.rpc("ensure_general_item");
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
    generalId: generalError ? null : (generalId ?? null),
  };
}
