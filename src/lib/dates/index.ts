/**
 * All date / time-zone logic lives here. Dates without time are plain
 * "YYYY-MM-DD" strings (a calendar day in the user's time zone).
 */
export type LocalDate = string; // YYYY-MM-DD

export const DEFAULT_TIMEZONE = "Asia/Jerusalem";

export function partsInZone(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get("year"),
    month: get("month"),
    day: get("day"),
    hour: get("hour"),
    minute: get("minute"),
    second: get("second"),
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The calendar day of `instant` in `timeZone`. */
export function toLocalDate(instant: Date | string, timeZone: string): LocalDate {
  const { year, month, day } = partsInZone(new Date(instant), timeZone);
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Today's date in the user's time zone. */
export function todayIn(timeZone: string, now: Date = new Date()): LocalDate {
  return toLocalDate(now, timeZone);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

export function parseLocal(date: LocalDate): { y: number; m: number; d: number } {
  const [y, m, d] = date.split("-").map(Number);
  return { y, m, d };
}

/** "14.12.2026" */
export function formatDate(date: LocalDate): string {
  const { y, m, d } = parseLocal(date);
  return `${d}.${m}.${y}`;
}

/** "14.12" */
export function formatShortDate(date: LocalDate): string {
  const { m, d } = parseLocal(date);
  return `${d}.${m}`;
}

/** "יום ראשון, 14 בדצמבר 2026" */
export function formatLongDate(date: LocalDate): string {
  const { y, m, d } = parseLocal(date);
  return new Intl.DateTimeFormat("he-IL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** "יום שני" (17ז: week calendar headers, in words). */
export function formatWeekday(date: LocalDate): string {
  const { y, m, d } = parseLocal(date);
  return new Intl.DateTimeFormat("he-IL", { weekday: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** "יום ב׳" */
export function formatWeekdayShort(date: LocalDate): string {
  const { y, m, d } = parseLocal(date);
  return new Intl.DateTimeFormat("he-IL", { weekday: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** "14.12.2026, 23:30" for an instant shown in the user's time zone. */
export function formatDateTime(instant: Date | string, timeZone: string): string {
  const p = partsInZone(new Date(instant), timeZone);
  return `${p.day}.${p.month}.${p.year}, ${pad(p.hour)}:${pad(p.minute)}`;
}

/** Common time zones offered in settings (any valid IANA zone is accepted). */
export const COMMON_TIMEZONES = [
  "Asia/Jerusalem",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Bangkok",
  "Asia/Tokyo",
  "Australia/Sydney",
  "UTC",
] as const;

export * from "./periods";
export * from "./time";
