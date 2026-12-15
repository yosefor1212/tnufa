"use server";

import { revalidatePath } from "next/cache";
import { isLocalDate, isTimeOfDay, shortTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { withColumnFallback } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";

export type MoveResult = { error?: string; fieldErrors?: Record<string, string> };

/**
 * Moves a task to a day and (optionally) an hour: by drag, or by the "move" dialog. RLS allows it
 * only on tasks of items I can edit. A reminder that needs an hour is dropped with the hour.
 */
export async function moveTask(
  taskId: string,
  date: string,
  time: string | null,
): Promise<MoveResult> {
  const s = he.schedule;
  if (!/^[0-9a-f-]{36}$/i.test(taskId)) return { error: he.common.genericError };
  if (!isLocalDate(date)) return { fieldErrors: { "move-date": s.errors.date } };
  if (time && !isTimeOfDay(time)) return { fieldErrors: { "move-time": s.errors.time } };
  const supabase = await createClient();
  const base = { scheduled_on: date, scheduled_at: time ? shortTime(time) : null };
  // Before migration 0014 there is no reminder column: the read fails and nothing is dropped.
  const { data: row } = await supabase
    .from("tasks")
    .select("remind")
    .eq("id", taskId)
    .maybeSingle();
  const dropRemind = !time && !!row?.remind && row.remind !== "morning";
  const { data, error } = await withColumnFallback([
    () =>
      supabase
        .from("tasks")
        .update(dropRemind ? { ...base, remind: null } : base)
        .eq("id", taskId)
        .select("id, item_id"),
    () => supabase.from("tasks").update(base).eq("id", taskId).select("id, item_id"),
  ]);
  if (error && error.code !== "42501") return { error: he.common.genericError };
  if (error || !data?.length) return { error: he.tasks.errors.noPermission };
  revalidatePath("/calendar");
  revalidatePath("/today");
  revalidatePath(`/items/${data[0].item_id}`);
  return {};
}
