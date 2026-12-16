import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayIn, type LocalDate } from "@/lib/dates";
import {
  nextOccurrence,
  parseChecklist,
  parseRecurrence,
  resetChecklist,
  seriesAllows,
  parseRecurrenceFields,
  type Occurrence,
  type PlanFields,
  type Recurrence,
} from "@/lib/planning";
import { isMissingColumn } from "@/lib/supabase/missing-column";
import type { Database, Json, TaskRow } from "@/types/database";

type Client = SupabaseClient<Database>;

/** The first occurrence on or after `today` (a late finish doesn't create a pile of old ones). */
export function upcoming(
  rule: NonNullable<ReturnType<typeof parseRecurrence>>,
  from: Occurrence,
  today: LocalDate,
  doneOnDate?: number,
): Occurrence {
  let next = nextOccurrence(rule, from, doneOnDate);
  for (let i = 0; i < 1000 && next.date < today; i++) next = nextOccurrence(rule, next);
  return next;
}

/**
 * After a recurring task is finished: creates the next occurrence from the rule's template.
 * Once only: prev_task_id is unique, so a double click or a second tab changes nothing.
 */
export async function createNextOccurrence(
  supabase: Client,
  task: TaskRow,
  timeZone: string,
): Promise<void> {
  const rule = parseRecurrence(task.recurrence);
  if (!rule || !task.series_id) return;
  const today = todayIn(timeZone);
  const date = task.scheduled_on ?? today;
  // 17ז: "several times a day" without hours: count what's done on that day (this one included).
  let doneOnDate: number | undefined;
  if ((rule.perDay ?? 1) > 1) {
    const { count } = await supabase
      .from("tasks")
      .select("id", { count: "exact", head: true })
      .eq("series_id", task.series_id)
      .eq("status", "done")
      .eq("scheduled_on", date);
    doneOnDate = count ?? undefined;
  }
  const next = upcoming(rule, { date, time: task.scheduled_at ?? null }, today, doneOnDate);
  // Stage 1 part 2: a paused series, or one past its end day, creates nothing more.
  if (!seriesAllows(rule, next.date)) return;
  const { error } = await supabase.from("tasks").insert({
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
    prev_task_id: task.id,
    // Only once migration 0026 ran (the column came back with the task): the same list, unticked.
    ...(task.checklist === undefined
      ? {}
      : { checklist: resetChecklist(parseChecklist(task.checklist) ?? []) as Json }),
  });
  if (error && error.code !== "23505" && !isMissingColumn(error)) {
    console.error("next occurrence failed", error.code);
  }
}

/** Un-finishing an occurrence takes back the next one it created, if nobody finished it yet. */
export async function removeNextOccurrence(supabase: Client, taskId: string): Promise<void> {
  await supabase.from("tasks").delete().eq("prev_task_id", taskId).eq("status", "open");
}

/** The repeat fields as task columns; the first occurrence is the task's day, or today. */
export function repeatFields(
  fd: FormData,
  suffix: string,
  title: string,
  plan: PlanFields,
  today: string,
):
  | { error: string; field: string }
  | { rule: null }
  | { rule: Recurrence; columns: Record<string, unknown> & { series_id: string } } {
  const start = plan.scheduled_on ?? today;
  const parsed = parseRecurrenceFields(fd, suffix, start, {
    title,
    urgency: plan.urgency,
    duration_min: plan.duration_min,
    remind: plan.remind ?? null,
  });
  if ("error" in parsed) return parsed;
  if (!parsed.rule) return { rule: null };
  const rule = parsed.rule;
  return {
    rule,
    columns: {
      scheduled_on: start,
      scheduled_at: plan.scheduled_at ?? rule.times[0] ?? null,
      recurrence: rule as unknown as Json,
      series_id: crypto.randomUUID(),
    },
  };
}
