"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { addTask } from "@/features/tasks";
import type { FormResult } from "@/lib/forms";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * "הרגל חדש" (17ב): a repeating task marked as a habit, in the chosen item or in my "כללי" item.
 * The task form's own action does the work (title, rule, permissions).
 */
export async function createHabit(
  _prev: FormResult | undefined,
  fd: FormData,
): Promise<FormResult | undefined> {
  if (!String(fd.get("title") ?? "").trim()) {
    return { fieldErrors: { "new-task": he.forms.required(he.habits.nameLabel) } };
  }
  let itemId = String(fd.get("item") ?? "");
  if (!UUID.test(itemId)) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("ensure_general_item");
    if (error || !data) return { fieldErrors: { "habit-item": he.habits.chooseItem } };
    itemId = data;
  }
  fd.set("repeat_habit", "1");
  if (!fd.get("repeat")) fd.set("repeat", "daily");
  const result = await addTask(itemId, undefined, fd);
  if (result?.error || result?.fieldErrors) return result;
  revalidatePath("/habits");
  return { success: he.habits.created };
}
