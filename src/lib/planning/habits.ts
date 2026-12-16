import { addDays, weekdayOf, type LocalDate } from "@/lib/dates";
import { nextDate, timesPerDay, type Recurrence } from "./recurrence";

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
  /** 17ז: "day" streaks count due dates; "week" (a weekly target) counts weeks that reached it. */
  unit: "day" | "week";
  current: number;
  best: number;
  /** Due dates (or weeks) so far, and how many of them were done. */
  due: number;
  done: number;
  /** Today is a due date, and whether it's done already. */
  dueToday: boolean;
  doneToday: boolean;
  /** Progress in the current period: today (several times a day) or this week (weekly target). */
  progress: { count: number; target: number };
};

const sundayFirst = (date: LocalDate, weekStart: number) =>
  addDays(date, -((weekdayOf(date) - weekStart + 7) % 7));

export function habitStats(
  rule: Recurrence,
  counts: Map<LocalDate, number>,
  today: LocalDate,
  weekStart = 0,
): HabitStats {
  if (rule.perWeek) return weeklyStats(rule, rule.perWeek, counts, today, weekStart);
  const target = timesPerDay(rule);
  const doneDates = new Set([...counts].filter(([, n]) => n >= target).map(([d]) => d));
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
  return {
    unit: "day",
    current,
    best,
    due: dues.length,
    done,
    dueToday,
    doneToday,
    progress: { count: Math.min(target, counts.get(today) ?? 0), target },
  };
}

/** A weekly target: a week counts when it has `target` done days; this week doesn't break the streak yet. */
function weeklyStats(
  rule: Recurrence,
  target: number,
  counts: Map<LocalDate, number>,
  today: LocalDate,
  weekStart: number,
): HabitStats {
  const thisWeek = sundayFirst(today, weekStart);
  const doneIn = (start: LocalDate) => {
    let n = 0;
    for (let d = 0; d < 7; d++) if ((counts.get(addDays(start, d)) ?? 0) > 0) n += 1;
    return n;
  };
  const weeks: LocalDate[] = [];
  for (let w = sundayFirst(rule.anchor, weekStart); w <= thisWeek && weeks.length < 600;) {
    weeks.push(w);
    w = addDays(w, 7);
  }
  let best = 0;
  let run = 0;
  let done = 0;
  for (const w of weeks) {
    if (doneIn(w) >= target) {
      done += 1;
      run += 1;
      best = Math.max(best, run);
    } else if (w !== thisWeek) run = 0;
  }
  let current = 0;
  for (let i = weeks.length - 1; i >= 0; i--) {
    if (doneIn(weeks[i]) >= target) current += 1;
    else if (weeks[i] === thisWeek) continue;
    else break;
  }
  const count = Math.min(target, doneIn(thisWeek));
  const doneToday = (counts.get(today) ?? 0) > 0;
  return {
    unit: "week",
    current,
    best,
    due: weeks.length,
    done,
    dueToday: count < target && !doneToday,
    doneToday,
    progress: { count, target },
  };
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
