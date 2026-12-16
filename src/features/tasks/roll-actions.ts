"use server";

import { todayIn } from "@/lib/dates";
import {
  nextOccurrence,
  parseChecklist,
  parseRecurrence,
  resetChecklist,
  seriesAllows,
} from "@/lib/planning";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { Json } from "@/types/database";

const MAX_STEPS = 62;

/**
 * Stage 1 part 2: a series marked "an occurrence for every day or week" gets the missing
 * occurrences without waiting for the late one to be finished. Called when Today opens.
 * The old occurrence stays open (it counts as "not done"); each new one is chained with
 * prev_task_id, which is unique, so running this twice (or finishing the old one later) adds nothing.
 */
export async function rollMissedOccurrences(): Promise<void> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const today = todayIn(profile.timezone);
  const { data: late, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("status", "open")
    .not("recurrence", "is", null)
    .lt("scheduled_on", today)
    .limit(200);
  if (error || !late?.length) return;

  for (const task of late) {
    const rule = parseRecurrence(task.recurrence);
    if (!rule?.each || !task.series_id || !task.scheduled_on) continue;
    let from = { date: task.scheduled_on, time: task.scheduled_at ?? null };
    let prevId = task.id;
    for (let i = 0; i < MAX_STEPS; i++) {
      const next = nextOccurrence(rule, from);
      if (next.date > today || !seriesAllows(rule, next.date)) break;
      const { data, error: insertError } = await supabase
        .from("tasks")
        .insert({
          item_id: task.item_id,
          title: rule.template.title,
          urgency: rule.template.urgency,
          duration_min: rule.template.duration_min,
          remind: rule.template.remind,
          assignee_id: task.assignee_id,
          kind: task.kind ?? "task",
          scheduled_on: next.date,
          scheduled_at: next.time,
          recurrence: task.recurrence as Json,
          series_id: task.series_id,
          prev_task_id: prevId,
          ...(task.checklist === undefined
            ? {}
            : { checklist: resetChecklist(parseChecklist(task.checklist) ?? []) as Json }),
        })
        .select("id");
      // 23505: the next one already exists (made earlier, or by finishing the old one): stop here.
      if (insertError || !data?.[0]) break;
      prevId = data[0].id;
      from = next;
    }
  }
}
