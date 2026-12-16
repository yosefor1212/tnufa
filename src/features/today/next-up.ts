/**
 * "הבא בתור" (17ג), pure: which open task of today comes next. The next one by its hour (still to
 * come, or running now within its duration); without one, a task whose hour has passed (17ט, the
 * earliest first), then the most urgent of the rest, in list order.
 */
import { timeToMinutes } from "@/lib/dates";
import { urgencyRank } from "@/lib/planning";
import type { TodayEntry } from "./types";

export type NextUp = {
  entry: TodayEntry;
  /** Minutes until it starts; 0 = now; null = no hour (or its hour passed). */
  startsIn: number | null;
  /** 17ט: minutes since its hour, when its hour (and its length) is over. */
  lateBy: number | null;
};

type LateTask = {
  status: string;
  scheduled_at: string | null;
  scheduled_on: string | null;
  duration_min: number | null;
};

/**
 * 17ט: how late an open task is, in minutes since its hour, once its hour and length are over
 * today ("לבנות אתר" at 09:00, now 11:35 → 155). Null when it has no hour, is done, or its hour
 * is on another day (a task from an earlier day already says so in the row).
 */
export function lateMinutes(task: LateTask, today: string, nowMinutes: number): number | null {
  if (task.status === "done" || !task.scheduled_at) return null;
  if (task.scheduled_on && task.scheduled_on !== today) return null;
  const start = timeToMinutes(task.scheduled_at);
  const end = start + (task.duration_min ?? 0);
  return nowMinutes > end && nowMinutes > start ? nowMinutes - start : null;
}

export function nextUp(open: TodayEntry[], nowMinutes: number, today: string): NextUp | null {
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
  if (soonest) {
    return {
      entry: soonest.e,
      startsIn: Math.max(0, soonest.start - nowMinutes),
      lateBy: null,
    };
  }
  const late = live
    .map((e) => ({ e, by: lateMinutes(e.task, today, nowMinutes) }))
    .filter((l): l is { e: TodayEntry; by: number } => l.by !== null)
    .sort((a, b) => b.by - a.by)[0];
  if (late) return { entry: late.e, startsIn: null, lateBy: late.by };
  const rest = [...live].sort((a, b) => urgencyRank(a.task.urgency) - urgencyRank(b.task.urgency));
  return { entry: rest[0]!, startsIn: null, lateBy: null };
}
