/**
 * "הבא בתור" (17ג), pure: which open task of today comes next. The next one by its hour (still to
 * come, or running now within its duration); without one, the most urgent of the rest, in list order.
 */
import { timeToMinutes } from "@/lib/dates";
import { urgencyRank } from "@/lib/planning";
import type { TodayEntry } from "./types";

export type NextUp = {
  entry: TodayEntry;
  /** Minutes until it starts; 0 = now; null = no hour (or its hour passed). */
  startsIn: number | null;
};

export function nextUp(open: TodayEntry[], nowMinutes: number): NextUp | null {
  const live = open.filter((e) => e.task.status !== "done");
  if (!live.length) return null;
  const timed = live
    .filter((e) => e.task.scheduled_at)
    .map((e) => {
      const start = timeToMinutes(e.task.scheduled_at!);
      const end = start + (e.task.duration_min ?? 0);
      return { e, start, end };
    })
    .filter((t) => t.end >= nowMinutes || t.start >= nowMinutes)
    .sort((a, b) => a.start - b.start);
  const soonest = timed[0];
  if (soonest) return { entry: soonest.e, startsIn: Math.max(0, soonest.start - nowMinutes) };
  const rest = [...live].sort((a, b) => urgencyRank(a.task.urgency) - urgencyRank(b.task.urgency));
  return { entry: rest[0]!, startsIn: null };
}
