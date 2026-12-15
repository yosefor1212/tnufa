"use server";

import { revalidatePath } from "next/cache";
import type { FormResult } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { parseChecklist } from "@/lib/planning";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { MAX_TEMPLATE_TASKS, parsePayload } from "./payload";

const UUID = /^[0-9a-f-]{36}$/i;

/** Saves an item's tasks (with their checklists) and tags as a personal template. */
export async function saveItemAsTemplate(
  itemId: string,
  _prev: FormResult | undefined,
  fd: FormData,
): Promise<FormResult | undefined> {
  const t = he.templates;
  const name = String(fd.get("template-name") ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!name) return { fieldErrors: { "template-name": he.forms.required(t.nameLabel) } };
  if (name.length > 60) {
    return { fieldErrors: { "template-name": he.forms.tooLong(t.nameLabel, 60) } };
  }
  if (!UUID.test(itemId)) return { error: he.common.genericError };
  const profile = await requireProfile();
  const supabase = await createClient();
  const [{ data: item }, { data: tasks }] = await Promise.all([
    supabase.from("items").select("*").eq("id", itemId).maybeSingle(),
    supabase.from("tasks").select("*").eq("item_id", itemId).order("created_at"),
  ]);
  if (!item) return { error: he.items.errors.noPermission };
  // parsePayload keeps only what a template may hold.
  const payload = parsePayload({
    description: item.description,
    tags: item.tags ?? [],
    tasks: (tasks ?? []).slice(0, MAX_TEMPLATE_TASKS).map((task) => ({
      title: task.title,
      urgency: task.urgency,
      duration_min: task.duration_min,
      kind: task.kind,
      checklist: (parseChecklist(task.checklist) ?? []).map((c) => c.title),
    })),
  });
  const { error } = await supabase
    .from("item_templates")
    .upsert({ user_id: profile.id, name, payload }, { onConflict: "user_id,name" });
  if (isMissingTable(error)) return { error: t.notReady };
  if (error?.code === "23514") return { error: t.tooMany };
  if (error) return { error: he.common.genericError };
  revalidatePath("/items");
  revalidatePath("/settings");
  return { success: t.saved };
}

export async function deleteTemplate(id: string): Promise<FormResult> {
  if (!UUID.test(id)) return { error: he.common.genericError };
  const supabase = await createClient();
  const { error } = await supabase.from("item_templates").delete().eq("id", id);
  if (error) return { error: he.common.genericError };
  revalidatePath("/settings");
  revalidatePath("/items");
  return {};
}
