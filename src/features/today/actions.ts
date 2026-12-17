"use server";

import { revalidatePath } from "next/cache";
import { he } from "@/lib/i18n/he";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import { todayIn } from "@/lib/dates";
import { isMissingColumn } from "@/lib/supabase/missing-column";

/** Hides an in-app alert for a week ("focus" or "stuck:<itemId>"). */
export async function dismissAlert(kind: string): Promise<{ error?: string } | undefined> {
  if (
    !/^(focus|stuck:[0-9a-f-]{36}|tip:(overdue|too-many-active|no-focus|goal-no-task|stuck))$/i.test(
      kind,
    )
  ) {
    return { error: he.common.genericError };
  }
  const profile = await requireProfile();
  const supabase = await createClient();
  const { error } = await supabase
    .from("dismissed_alerts")
    .upsert(
      { user_id: profile.id, kind, dismissed_at: new Date().toISOString() },
      { onConflict: "user_id,kind" },
    );
  if (error) return { error: he.common.genericError };
  revalidatePath("/today");
  return undefined;
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * My manual order of the open tasks on the today list (stage 2 part 4): the ids from first to last.
 * A task that is on the list only because it was planned for today gets a selection row, so it can
 * be placed too. Before migration 0036 the position column is missing and a friendly error returns.
 */
export async function reorderToday(
  orderedTaskIds: string[],
): Promise<{ error?: string } | undefined> {
  if (
    !orderedTaskIds.length ||
    orderedTaskIds.length > 500 ||
    !orderedTaskIds.every((id) => UUID.test(id))
  ) {
    return { error: he.common.genericError };
  }
  const profile = await requireProfile();
  const supabase = await createClient();
  const { data: existing, error: readError } = await supabase
    .from("today_selections")
    .select("task_id")
    .eq("user_id", profile.id)
    .is("removed_at", null)
    .in("task_id", orderedTaskIds);
  if (readError) return { error: he.common.genericError };
  const has = new Set((existing ?? []).map((s) => s.task_id));
  const today = todayIn(profile.timezone);
  for (const [index, taskId] of orderedTaskIds.entries()) {
    const result = has.has(taskId)
      ? await supabase
          .from("today_selections")
          .update({ position: index })
          .eq("user_id", profile.id)
          .eq("task_id", taskId)
          .is("removed_at", null)
      : await supabase
          .from("today_selections")
          .insert({ user_id: profile.id, task_id: taskId, selected_on: today, position: index });
    if (result.error) {
      return {
        error: isMissingColumn(result.error)
          ? he.stage2.today.unavailable
          : he.tasks.errors.noPermission,
      };
    }
  }
  revalidatePath("/today");
  return undefined;
}
