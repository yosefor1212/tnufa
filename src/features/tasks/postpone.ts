"use server";

import { revalidatePath } from "next/cache";
import { addDays, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { TaskActionResult } from "./types";
import { addToToday } from "./actions";

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * "דחייה למחר" (17ב): off my list today, and planned for tomorrow (the hour, if any, stays), so it
 * comes back on its own tomorrow. Replaces the plain "take off today" on the Today screen.
 */
export async function postponeToTomorrow(taskId: string): Promise<TaskActionResult> {
  if (!UUID.test(taskId)) return { error: he.common.genericError };
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const { error } = await supabase
    .from("today_selections")
    .update({ removed_at: new Date().toISOString() })
    .eq("user_id", profile.id)
    .eq("task_id", taskId)
    .is("removed_at", null);
  if (error) return { error: he.common.genericError };
  const { data, error: planError } = await supabase
    .from("tasks")
    .update({ scheduled_on: addDays(today, 1) })
    .eq("id", taskId)
    .select("item_id");
  if (planError && planError.code !== "42501") return { error: he.common.genericError };
  revalidatePath("/today");
  revalidatePath("/calendar");
  if (data?.[0]) revalidatePath(`/items/${data[0].item_id}`);
  return undefined;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "בטל" after a postpone (17ו): the planned day as it was, and back on my list today. */
export async function undoPostpone(
  taskId: string,
  scheduledOn: string | null,
): Promise<TaskActionResult> {
  if (!UUID.test(taskId) || (scheduledOn !== null && !DATE.test(scheduledOn))) {
    return { error: he.common.genericError };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ scheduled_on: scheduledOn })
    .eq("id", taskId);
  if (error && error.code !== "42501") return { error: he.common.genericError };
  return addToToday([taskId]);
}
