import type { LocalDate } from "@/lib/dates";
import type { Recurrence } from "./recurrence";

/**
 * Stage 1 part 2: a recurring series can be paused or ended, and its occurrences are counted:
 * done, not done (past their day and still open) and postponed (moved to another day).
 * Pure: no database, no clock.
 */

/** May the series have an occurrence on this date? Not while paused, not after its end day. */
export function seriesAllows(rule: Recurrence, date: LocalDate): boolean {
  if (rule.paused) return false;
  return !rule.until || date <= rule.until;
}

export type SeriesTask = {
  status: "open" | "done" | "cancelled";
  scheduled_on: LocalDate | null;
  /** How many times this occurrence was moved to another day (missing before migration 0033). */
  postponed_count?: number | null;
};

export type SeriesStats = {
  done: number;
  /** Open and past their day. A postponed occurrence is not here: it has a new day. */
  notDone: number;
  /** Occurrences that were moved at least once (done or not). */
  postponed: number;
  /** done / (done + notDone), 0–100; null when nothing is due yet. */
  percent: number | null;
};

export function seriesStats(tasks: readonly SeriesTask[], today: LocalDate): SeriesStats {
  let done = 0;
  let notDone = 0;
  let postponed = 0;
  for (const t of tasks) {
    if (t.status === "done") done++;
    else if (t.scheduled_on && t.scheduled_on < today) notDone++;
    if ((t.postponed_count ?? 0) > 0) postponed++;
  }
  const due = done + notDone;
  return { done, notDone, postponed, percent: due ? Math.round((done / due) * 100) : null };
}
