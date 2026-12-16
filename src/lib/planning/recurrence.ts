import { addDays, daysBetween, parseLocal, weekdayOf, type LocalDate } from "@/lib/dates";
import type { TaskRemind, TaskUrgency } from "@/types/database";

/**
 * Recurring tasks (11a). The rule and a template live on the task (tasks.recurrence):
 * finishing an occurrence creates the next one from the template, on the next date (and time).
 * Pure: no database, no clock.
 */
export type RecurrenceFreq = "daily" | "weekly" | "monthly" | "yearly";
export const RECURRENCE_FREQS: readonly RecurrenceFreq[] = ["daily", "weekly", "monthly", "yearly"];

export type RecurrenceTemplate = {
  title: string;
  urgency: TaskUrgency | null;
  duration_min: number | null;
  remind: TaskRemind | null;
};

export type Recurrence = {
  freq: RecurrenceFreq;
  /** Every N days / weeks / months / years. */
  interval: number;
  /** weekly: days of the week, 0 = Sunday. Empty = the start's weekday. */
  weekdays: number[];
  /** monthly: day of the month (1–31; short months use their last day). null = the start's day. */
  monthDay: number | null;
  /** Several times a day: "HH:MM", sorted. One or none = once a day (at the task's own time). */
  times: string[];
  /** The first occurrence's date: weeks and months are counted from it. */
  anchor: LocalDate;
  template: RecurrenceTemplate;
  /** 14ב: a habit, shown with a streak and a yearly map. */
  habit?: boolean;
  /** 17ז: several times a day without set hours (2–12): the next occurrence stays on the same day until done this many times. */
  perDay?: number;
  /** 17ז: a weekly target (1–7 times a week), on a daily rule; the streak is counted in weeks. */
  perWeek?: number;
  /** Stage 1 part 2: the series is paused: finishing an occurrence creates no next one. */
  paused?: boolean;
  /** Stage 1 part 2: the last day the series may have an occurrence (inclusive). Later = it ended. */
  until?: LocalDate;
  /** Stage 1 part 2: an occurrence for every day or week, even when the previous one was not done. */
  each?: boolean;
};

export type Occurrence = { date: LocalDate; time: string | null };

const pad = (n: number) => String(n).padStart(2, "0");
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

function monthsLater(date: LocalDate, months: number, day: number): LocalDate {
  const { y, m } = parseLocal(date);
  const total = y * 12 + (m - 1) + months;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${pad(nm)}-${pad(Math.min(day, daysInMonth(ny, nm)))}`;
}

/** Sunday of the week the date is in. */
const weekStartOf = (date: LocalDate) => addDays(date, -weekdayOf(date));

/** The next date after `date` (exclusive) that the rule falls on. */
export function nextDate(rule: Recurrence, date: LocalDate): LocalDate {
  const every = Math.max(1, Math.floor(rule.interval));
  switch (rule.freq) {
    case "daily":
      return addDays(date, every);
    case "weekly": {
      const days = rule.weekdays.length ? rule.weekdays : [weekdayOf(rule.anchor)];
      const anchorWeek = weekStartOf(rule.anchor);
      for (let d = 1; d <= 7 * every + 7; d++) {
        const candidate = addDays(date, d);
        const weeks = Math.round(daysBetween(anchorWeek, weekStartOf(candidate)) / 7);
        if (days.includes(weekdayOf(candidate)) && weeks % every === 0) return candidate;
      }
      return addDays(date, 7 * every);
    }
    case "monthly": {
      const day = rule.monthDay ?? parseLocal(rule.anchor).d;
      // the next month in the cycle; same month if its day is still ahead
      const { y, m, d } = parseLocal(date);
      const a = parseLocal(rule.anchor);
      const sinceAnchor = (y - a.y) * 12 + (m - a.m);
      const offset = ((sinceAnchor % every) + every) % every;
      const thisMonth = monthsLater(date, 0, day);
      if (offset === 0 && parseLocal(thisMonth).d > d) return thisMonth;
      return monthsLater(date, offset === 0 ? every : every - offset, day);
    }
    case "yearly": {
      const a = parseLocal(rule.anchor);
      const { y } = parseLocal(date);
      for (let year = y; year <= y + every + 1; year++) {
        if ((year - a.y) % every !== 0) continue;
        const candidate = `${year}-${pad(a.m)}-${pad(Math.min(a.d, daysInMonth(year, a.m)))}`;
        if (candidate > date) return candidate;
      }
      return monthsLater(date, 12 * every, a.d);
    }
  }
}

/**
 * The occurrence after this one: a later time the same day (several times a day),
 * or the next date at the first time (or the same time as now).
 */
export function nextOccurrence(
  rule: Recurrence,
  current: Occurrence,
  /** Occurrences already done on `current.date` (with this one): "several times a day" stays on the day until it's reached. */
  doneOnDate?: number,
): Occurrence {
  const times = [...rule.times].sort();
  if (times.length > 1 && current.time) {
    const later = times.find((t) => t > current.time!.slice(0, 5));
    if (later) return { date: current.date, time: later };
  }
  if ((rule.perDay ?? 1) > 1 && doneOnDate !== undefined && doneOnDate < rule.perDay!) {
    return { date: current.date, time: times.length > 1 ? null : current.time };
  }
  return { date: nextDate(rule, current.date), time: times[0] ?? current.time };
}

/** How many times a day counts as done: the hours, or "several times a day". */
export const timesPerDay = (rule: Recurrence) => Math.max(1, rule.perDay ?? 1, rule.times.length);

/** "כל יום", "כל שבועיים בימים א, ג", ... built by the caller from these parts. */
export function describeParts(rule: Recurrence) {
  return {
    freq: rule.freq,
    every: Math.max(1, rule.interval),
    weekdays: [...(rule.weekdays.length ? rule.weekdays : [weekdayOf(rule.anchor)])].sort(),
    monthDay: rule.monthDay ?? parseLocal(rule.anchor).d,
    yearDate: rule.anchor.slice(5),
    times: [...rule.times].sort(),
    perDay: rule.perDay ?? 1,
    perWeek: rule.perWeek ?? 0,
  };
}

const intIn = (v: unknown, min: number, max: number) =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? (v as number) : undefined;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Reads a stored rule (jsonb) safely; anything malformed → null (the task just doesn't repeat). */
export function parseRecurrence(raw: unknown): Recurrence | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const freq = RECURRENCE_FREQS.find((f) => f === r.freq);
  const anchor =
    typeof r.anchor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.anchor) ? r.anchor : null;
  const t = (r.template ?? {}) as Record<string, unknown>;
  if (!freq || !anchor || typeof t.title !== "string") return null;
  const interval = Number(r.interval);
  return {
    freq,
    interval: Number.isInteger(interval) && interval >= 1 && interval <= 365 ? interval : 1,
    weekdays: Array.isArray(r.weekdays)
      ? [...new Set(r.weekdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))]
      : [],
    monthDay:
      Number.isInteger(r.monthDay) && (r.monthDay as number) >= 1 && (r.monthDay as number) <= 31
        ? (r.monthDay as number)
        : null,
    times: Array.isArray(r.times)
      ? [
          ...new Set(r.times.filter((x): x is string => typeof x === "string" && TIME.test(x))),
        ].sort()
      : [],
    anchor,
    template: {
      title: t.title,
      urgency: (t.urgency as TaskUrgency | null) ?? null,
      duration_min: typeof t.duration_min === "number" ? t.duration_min : null,
      remind: (t.remind as TaskRemind | null) ?? null,
    },
    ...(r.habit === true ? { habit: true } : {}),
    ...(intIn(r.perDay, 2, 12) ? { perDay: r.perDay as number } : {}),
    ...(freq === "daily" && intIn(r.perWeek, 1, 7) ? { perWeek: r.perWeek as number } : {}),
    ...(r.paused === true ? { paused: true } : {}),
    ...(typeof r.until === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.until)
      ? { until: r.until }
      : {}),
    ...(r.each === true ? { each: true } : {}),
  };
}
