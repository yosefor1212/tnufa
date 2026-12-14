import { daysBetween, toLocalDate, type LocalDate } from "@/lib/dates";
import type { ItemRow } from "@/types/database";

/** Stages in which an item is expected to move forward. */
const WORKING_STAGES: ItemRow["stage"][] = ["validating", "building", "active"];
/** Stages that count toward the focus alert ("in the works"). */
const FOCUS_STAGES: ItemRow["stage"][] = ["validating", "building"];

type StuckInput = Pick<
  ItemRow,
  "stage" | "is_paused" | "archived_at" | "created_at" | "stage_changed_at" | "parked"
>;

/**
 * "Stuck" (spec §7): not parked, not paused, not archived, in validating/building/active,
 * and no task completed for `stuckDays` days. With no completion yet, counting
 * starts at creation or the last stage change (the later of the two).
 */
export function isStuck(
  item: StuckInput,
  lastCompletedAt: string | null,
  stuckDays: number,
  today: LocalDate,
  timeZone: string,
): boolean {
  if (item.parked || item.is_paused || item.archived_at || !WORKING_STAGES.includes(item.stage))
    return false;
  const since =
    lastCompletedAt ??
    (item.stage_changed_at > item.created_at ? item.stage_changed_at : item.created_at);
  return daysBetween(toLocalDate(since, timeZone), today) >= stuckDays;
}

/** Counts toward the focus alert: validating or building, not parked, not paused, not archived. */
export function isInTheWorks(
  item: Pick<ItemRow, "stage" | "is_paused" | "archived_at" | "parked">,
): boolean {
  return !item.parked && !item.is_paused && !item.archived_at && FOCUS_STAGES.includes(item.stage);
}

/** Latest completion time per item. */
export function lastCompletionByItem(
  tasks: { item_id: string; completed_at: string | null }[],
): Map<string, string> {
  const last = new Map<string, string>();
  for (const t of tasks) {
    if (!t.completed_at) continue;
    const prev = last.get(t.item_id);
    if (!prev || t.completed_at > prev) last.set(t.item_id, t.completed_at);
  }
  return last;
}
