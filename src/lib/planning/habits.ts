import { addDays, weekdayOf, type LocalDate } from "@/lib/dates";
import { nextDate, type Recurrence } from "./recurrence";

/**
 * Habits (14ב): a recurring task marked as a habit. The streak counts the rule's due dates that were
 * done, back from the latest one; today's due date doesn't break it while the day isn't over.
 * Pure: no database, no clock.
 */

/** Days in the yearly map: 53 weeks, so the first column is a whole week. */
export const MAP_WEEKS = 53;

/** The rule's due dates from its anchor up to and including `today` (at most `limit`, the latest). */
export function dueDates(rule: Recurrence, today: LocalDate, limit = 800): LocalDate[] {
  const out: LocalDate[] = [];
  const firstIsDue =
    rule.freq !== "weekly" ||
    !rule.weekdays.length ||
    rule.weekdays.includes(weekdayOf(rule.anchor));
  let d = firstIsDue ? rule.anchor : nextDate(rule, rule.anchor);
  for (let i = 0; d <= today && i < 5000; i++) {
    out.push(d);
    d = nextDate(rule, d);
  }
  return out.slice(-limit);
}

export type HabitStats = {
  current: number;
  best: number;
  /** Due dates so far, and how many of them were done. */
  due: number;
  done: number;
  /** Today is a due date, and whether it's done already. */
  dueToday: boolean;
  doneToday: boolean;
};

export function habitStats(
  rule: Recurrence,
  doneDates: Set<LocalDate>,
  today: LocalDate,
): HabitStats {
  const dues = dueDates(rule, today);
  const dueToday = dues.at(-1) === today;
  const doneToday = doneDates.has(today);
  let best = 0;
  let run = 0;
  let done = 0;
  for (const d of dues) {
    if (doneDates.has(d)) {
      done += 1;
      run += 1;
      best = Math.max(best, run);
    } else if (!(d === today)) run = 0;
  }
  // the current streak: back from the latest due date, skipping today if it's still open
  let current = 0;
  for (let i = dues.length - 1; i >= 0; i--) {
    const d = dues[i];
    if (doneDates.has(d)) current += 1;
    else if (d === today) continue;
    else break;
  }
  return { current, best, due: dues.length, done, dueToday, doneToday };
}

export type MapCell = { date: LocalDate; count: number; future: boolean };

/**
 * The yearly map: weeks (columns, oldest first) of 7 days from `weekStart`; the last column holds
 * today. Days after today are marked `future` (shown empty).
 */
export function yearMap(
  counts: Map<LocalDate, number>,
  today: LocalDate,
  weekStart: number,
): MapCell[][] {
  const lastWeekStart = addDays(today, -((weekdayOf(today) - weekStart + 7) % 7));
  const first = addDays(lastWeekStart, -7 * (MAP_WEEKS - 1));
  return Array.from({ length: MAP_WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(first, w * 7 + d);
      return { date, count: counts.get(date) ?? 0, future: date > today };
    }),
  );
}

/** 0 = none, 1 = once, 2 = twice, 3 = three or more (a habit several times a day). */
export const mapLevel = (count: number) => Math.min(3, count);
