import { he } from "@/lib/i18n/he";
import { parseLocal, type LocalDate } from "@/lib/dates";
import {
  RECURRENCE_FREQS,
  describeParts,
  type Recurrence,
  type RecurrenceTemplate,
} from "./recurrence";

const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/;

/** "08:00, 20:00" / "8:00 20:00" → ["08:00", "20:00"]; null when something isn't a time. */
export function parseTimes(raw: string): string[] | null {
  const parts = raw.split(/[\s,،;]+/).filter(Boolean);
  if (!parts.every((t) => TIME.test(t))) return null;
  return [...new Set(parts.map((t) => t.padStart(5, "0")))].sort();
}

export type RecurrenceParse = { rule: Recurrence | null } | { error: string; field: string };

/**
 * The "repeat" fields of a task form. `start` is the first occurrence's day (the task's day,
 * or today when it has none). Field ids are suffixed (e.g. "-new" or the task id).
 */
export function parseRecurrenceFields(
  fd: FormData,
  suffix: string,
  start: LocalDate,
  template: RecurrenceTemplate,
): RecurrenceParse {
  const e = he.planning.recurrence.errors;
  const get = (name: string) => String(fd.get(name) ?? "").trim();
  const freq = RECURRENCE_FREQS.find((f) => f === get("repeat"));
  if (!freq) return { rule: null };

  const everyRaw = get("repeat_every") || "1";
  const every = Number(everyRaw);
  if (!/^\d+$/.test(everyRaw) || every < 1 || every > 365) {
    return { error: e.every, field: `repeat-every-${suffix}` };
  }
  const weekdays =
    freq === "weekly"
      ? fd
          .getAll("repeat_days")
          .map(Number)
          .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
      : [];
  if (freq === "weekly" && fd.has("repeat_days_shown") && !weekdays.length) {
    return { error: e.days, field: `repeat-days-${suffix}` };
  }
  let monthDay: number | null = null;
  if (freq === "monthly") {
    const raw = get("repeat_month_day");
    monthDay = raw ? Number(raw) : parseLocal(start).d;
    if (!Number.isInteger(monthDay) || monthDay < 1 || monthDay > 31) {
      return { error: e.monthDay, field: `repeat-month-day-${suffix}` };
    }
  }
  const times = parseTimes(get("repeat_times"));
  if (times === null) return { error: e.times, field: `repeat-times-${suffix}` };
  return {
    rule: {
      freq,
      interval: every,
      weekdays: [...new Set(weekdays)].sort(),
      monthDay,
      times,
      anchor: start,
      template,
      ...(fd.get("repeat_habit") === "1" ? { habit: true } : {}),
    },
  };
}

/** The rule as one Hebrew line ("כל שבוע בימים א, ג"). */
export function recurrenceLabel(rule: Recurrence): string {
  return he.planning.recurrence.label(describeParts(rule));
}
