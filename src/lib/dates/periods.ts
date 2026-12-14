/**
 * Report periods (day / week / month / year) as calendar days in the user's
 * time zone, and the UTC instants that bound them for database queries.
 */
import { parseLocal, partsInZone, type LocalDate } from "./index";

export type Period = "day" | "week" | "month" | "year";
export const PERIODS: readonly Period[] = ["day", "week", "month", "year"];

const pad = (n: number) => String(n).padStart(2, "0");
const fromUtc = (t: Date): LocalDate =>
  `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
const toUtc = (date: LocalDate) => {
  const { y, m, d } = parseLocal(date);
  return new Date(Date.UTC(y, m - 1, d));
};

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return fromUtc(toUtc(value)) === value;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const t = toUtc(date);
  t.setUTCDate(t.getUTCDate() + days);
  return fromUtc(t);
}

/** 0 = Sunday … 6 = Saturday */
export function weekdayOf(date: LocalDate): number {
  return toUtc(date).getUTCDay();
}

/** First and last calendar day (inclusive) of the period containing `anchor`. */
export function periodRange(
  period: Period,
  anchor: LocalDate,
  weekStart: number,
): { start: LocalDate; end: LocalDate } {
  const { y, m } = parseLocal(anchor);
  switch (period) {
    case "day":
      return { start: anchor, end: anchor };
    case "week": {
      const start = addDays(anchor, -((weekdayOf(anchor) - weekStart + 7) % 7));
      return { start, end: addDays(start, 6) };
    }
    case "month":
      return { start: `${y}-${pad(m)}-01`, end: fromUtc(new Date(Date.UTC(y, m, 0))) };
    case "year":
      return { start: `${y}-01-01`, end: `${y}-12-31` };
  }
}

/** Start date of the period `delta` steps away from the one containing `anchor`. */
export function shiftPeriod(
  period: Period,
  anchor: LocalDate,
  delta: number,
  weekStart: number,
): LocalDate {
  const { start } = periodRange(period, anchor, weekStart);
  const { y, m } = parseLocal(start);
  switch (period) {
    case "day":
      return addDays(start, delta);
    case "week":
      return addDays(start, 7 * delta);
    case "month":
      return fromUtc(new Date(Date.UTC(y, m - 1 + delta, 1)));
    case "year":
      return `${y + delta}-01-01`;
  }
}

/** The UTC instant at which `date` starts (00:00) in `timeZone`. Handles DST. */
export function startOfDayInstant(date: LocalDate, timeZone: string): Date {
  const target = toUtc(date).getTime();
  let guess = target;
  for (let i = 0; i < 3; i++) {
    const p = partsInZone(new Date(guess), timeZone);
    const shown = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
    const diff = shown - target;
    if (diff === 0) break;
    guess -= diff;
  }
  return new Date(guess);
}

/** [from, to) instants covering the whole period, for "completed_at >= from and < to". */
export function periodInstants(
  period: Period,
  anchor: LocalDate,
  weekStart: number,
  timeZone: string,
): { from: string; to: string } {
  const { start, end } = periodRange(period, anchor, weekStart);
  return {
    from: startOfDayInstant(start, timeZone).toISOString(),
    to: startOfDayInstant(addDays(end, 1), timeZone).toISOString(),
  };
}

/** Dates of the period for display: "14.12.2026", "13.12–19.12.2026", "12.2026", "2026". */
export function formatPeriodDates(period: Period, anchor: LocalDate, weekStart: number): string {
  const { start, end } = periodRange(period, anchor, weekStart);
  const s = parseLocal(start);
  const e = parseLocal(end);
  switch (period) {
    case "day":
      return `${s.d}.${s.m}.${s.y}`;
    case "week":
      return s.y === e.y
        ? `${s.d}.${s.m}–${e.d}.${e.m}.${e.y}`
        : `${s.d}.${s.m}.${s.y}–${e.d}.${e.m}.${e.y}`;
    case "month":
      return `${s.m}.${s.y}`;
    case "year":
      return String(s.y);
  }
}

/** Hebrew month name and year, e.g. "דצמבר 2026". */
export function formatMonthYear(anchor: LocalDate): string {
  const { y, m } = parseLocal(anchor);
  return new Intl.DateTimeFormat("he-IL", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, 1)));
}

/** Whole calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

/** A due date (YYYY-MM-DD) is overdue once the local day after it has started. */
export function isOverdue(dueOn: LocalDate | null | undefined, today: LocalDate): boolean {
  return Boolean(dueOn) && (dueOn as LocalDate) < today;
}

/**
 * The week a weekly review plans for: on the first day of a week, that week;
 * on any other day, the week that starts next.
 */
export function planningWeekStart(today: LocalDate, weekStart: number): LocalDate {
  return addDays(today, (weekStart - weekdayOf(today) + 7) % 7);
}
