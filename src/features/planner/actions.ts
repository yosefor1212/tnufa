"use server";

import { revalidatePath } from "next/cache";
import { moveTask } from "@/features/schedule";

/** Places a task that has no day on a day of the plan (the calendar's move, so reminders stay right). */
export async function placeTask(
  taskId: string,
  date: string,
): Promise<{ error?: string } | undefined> {
  const r = await moveTask(taskId, date, null);
  if (r?.error) return { error: r.error };
  const field = Object.values(r?.fieldErrors ?? {})[0];
  if (field) return { error: field };
  revalidatePath("/planner");
  return undefined;
}
