/**
 * The Today screen's design (stage 9e), pure: greeting by hour, streak of days with a
 * completed task, morning / noon / evening groups, and the sentence on the progress card.
 */
import { addDays, timeToMinutes, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TodayEntry } from "./types";

export type DayPart = "morning" | "noon" | "evening" | "anytime";
export const DAY_PARTS: readonly DayPart[] = ["morning", "noon", "evening", "anytime"];

/** Before 12:00 morning, before 17:00 noon, then evening; no hour = "anytime". */
export function dayPartOf(time: string | null | undefined): DayPart {
  if (!time) return "anytime";
  const m = timeToMinutes(time);
  return m < 12 * 60 ? "morning" : m < 17 * 60 ? "noon" : "evening";
}

/** The open tasks by part of the day, keeping their order; empty parts left out. */
export function groupByDayPart(entries: TodayEntry[]): { part: DayPart; entries: TodayEntry[] }[] {
  return DAY_PARTS.map((part) => ({
    part,
    entries: entries.filter((e) => dayPartOf(e.task.scheduled_at) === part),
  })).filter((g) => g.entries.length);
}

export function greetingFor(minutesNow: number): string {
  const g = he.today.design.greeting;
  return minutesNow < 5 * 60
    ? g.night
    : minutesNow < 12 * 60
      ? g.morning
      : minutesNow < 17 * 60
        ? g.noon
        : minutesNow < 22 * 60
          ? g.evening
          : g.night;
}

/**
 * Days in a row with at least one task I completed, ending today (or yesterday, if nothing
 * is done yet today: the streak isn't broken until the day is over).
 */
export function streakDays(completedAt: string[], timeZone: string, today: string): number {
  const days = new Set(completedAt.map((at) => toLocalDate(at, timeZone)));
  let day = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(day)) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

/** The sentence on the progress card, by how much of today is done. */
export function progressSentence(done: number, total: number): string {
  const p = he.today.design.progress;
  if (!total) return p.none;
  if (done >= total) return p.all;
  if (done === 0) return p.start;
  return done / total >= 0.5 ? p.overHalf : p.going;
}

export type DaySummary = {
  remaining: number;
  done: number;
  /** Minutes the open tasks with a duration add up to; 0 when none has one. */
  minutes: number;
  items: number;
  overdue: number;
  /** The most important item among the open tasks (in focus, then my own order). */
  topItem: string | null;
};

/** The daily summary (stage 2 part 4), pure: what is left, how long, in how many items. */
export function daySummary(open: TodayEntry[], done: TodayEntry[], overdue: number): DaySummary {
  const importance = (e: TodayEntry) => (e.itemInFocus ? -1 : (e.itemRank ?? 1_000_000));
  const top = open.reduce<TodayEntry | null>(
    (best, e) => (best === null || importance(e) < importance(best) ? e : best),
    null,
  );
  return {
    remaining: open.length,
    done: done.length,
    minutes: open.reduce((n, e) => n + (e.task.duration_min ?? 0), 0),
    items: new Set(open.map((e) => e.itemId)).size,
    overdue,
    topItem: top && (top.itemInFocus || top.itemRank !== null) ? top.itemName : null,
  };
}
