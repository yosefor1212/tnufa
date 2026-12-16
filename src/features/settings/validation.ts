import { isTimeOfDay, isValidTimeZone, shortTime } from "@/lib/dates";
import { fieldErrors, parseNumberInput, type FieldErrors } from "@/lib/forms";
import { he } from "@/lib/i18n/he";

export type ProfileInput = Partial<{
  display_name: string;
  timezone: string;
  week_start: number;
  focus_limit: number;
  stuck_days: number;
  parking_days: number;
  parking_score_unlock: boolean;
  active_limit: number;
  weekly_email: boolean;
  work_start: string;
  work_end: string;
}>;

/** A whole number in range, or an error that names the field and the allowed range. */
function wholeNumber(fd: FormData, id: string, label: string, min: number, max: number) {
  const parsed = parseNumberInput(String(fd.get(id) ?? ""));
  const ok =
    parsed.ok &&
    parsed.value !== null &&
    Number.isInteger(parsed.value) &&
    parsed.value >= min &&
    parsed.value <= max;
  return ok
    ? { value: parsed.value as number, error: null }
    : { value: 0, error: he.forms.wholeBetween(label, min, max) };
}

/**
 * Parses a settings form (17ז: each group has its own form): only the fields it sends are read
 * and saved. A checkbox counts only with its "_shown" marker, so a form without it leaves it as is.
 * "כמה פריטים בעבודה במקביל" is one setting for both the Today alert and the items list.
 */
export function parseProfileForm(
  fd: FormData,
): { input: ProfileInput; errors?: undefined } | { input?: undefined; errors: FieldErrors } {
  const t = he.settings;
  const w = he.planning.workHours;
  const input: ProfileInput = {};
  const errors: Record<string, string | null> = {};

  if (fd.has("display_name")) {
    const name = String(fd.get("display_name") ?? "")
      .trim()
      .slice(0, 80);
    if (name) input.display_name = name;
    else errors.display_name = he.forms.required(t.displayName);
  }
  if (fd.has("timezone")) {
    const zone = String(fd.get("timezone") ?? "");
    if (isValidTimeZone(zone)) input.timezone = zone;
    else errors.timezone = t.invalidValues;
  }
  if (fd.has("week_start")) {
    const day = Number(fd.get("week_start"));
    if (Number.isInteger(day) && day >= 0 && day <= 6) input.week_start = day;
    else errors.week_start = t.invalidValues;
  }
  const numbers = [
    ["active_limit", t.focusLimit, 1, 50],
    ["focus_limit", t.focusLimit, 1, 50],
    ["stuck_days", t.stuckDays, 1, 365],
    ["parking_days", t.parkingDays, 0, 90],
  ] as const;
  for (const [id, label, min, max] of numbers) {
    if (!fd.has(id)) continue;
    const n = wholeNumber(fd, id, label, min, max);
    if (n.error) errors[id] = n.error;
    else input[id] = n.value;
  }
  if (input.active_limit !== undefined) input.focus_limit = input.active_limit;
  else if (input.focus_limit !== undefined) input.active_limit = input.focus_limit;
  if (fd.has("parking_shown")) input.parking_score_unlock = fd.get("parking_score_unlock") === "on";
  if (fd.has("weekly_email_shown")) input.weekly_email = fd.get("weekly_email") === "on";
  if (fd.has("work_start") || fd.has("work_end")) {
    const start = String(fd.get("work_start") ?? "09:00");
    const end = String(fd.get("work_end") ?? "18:00");
    const startOk = isTimeOfDay(start);
    const endOk = isTimeOfDay(end);
    errors.work_start = startOk ? null : w.invalidTime(w.start);
    errors.work_end = !endOk
      ? w.invalidTime(w.end)
      : startOk && shortTime(end) <= shortTime(start)
        ? w.endAfterStart
        : null;
    if (startOk && endOk) {
      input.work_start = shortTime(start);
      input.work_end = shortTime(end);
    }
  }
  const found = fieldErrors(errors);
  if (Object.keys(found).length) return { errors: found };
  return { input };
}
