/** Times of day ("HH:MM", 24h) without a date. Minutes since midnight for calculations. */
import { partsInZone, type LocalDate } from "./index";
import { startOfDayInstant } from "./periods";

const TIME = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

/** "09:30" or "09:30:00" (as Postgres returns `time`). */
export function isTimeOfDay(value: string): boolean {
  return TIME.test(value);
}

/** "09:30[:00]" → 570. */
export function timeToMinutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

/** 570 → "09:30". Wraps past midnight. */
export function minutesToTime(minutes: number): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** "09:30:00" → "09:30" for display and <input type="time">. */
export function shortTime(value: string): string {
  return value.slice(0, 5);
}

/** Minutes since local midnight of `now` in `timeZone`. */
export function minutesNowIn(timeZone: string, now: Date = new Date()): number {
  const p = partsInZone(now, timeZone);
  return p.hour * 60 + p.minute;
}

/** The instant of a local date + time in a time zone (DST-safe). */
export function localDateTimeInstant(date: LocalDate, time: string, timeZone: string): Date {
  const start = startOfDayInstant(date, timeZone);
  const guess = new Date(start.getTime() + timeToMinutes(time) * 60_000);
  // Across a DST change the day isn't 24h: correct by the difference in local minutes.
  const drift = minutesNowIn(timeZone, guess) - timeToMinutes(time);
  const fix = Math.abs(drift) > 720 ? 0 : drift;
  return new Date(guess.getTime() - fix * 60_000);
}
