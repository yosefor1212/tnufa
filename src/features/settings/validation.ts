import { isTimeOfDay, isValidTimeZone, shortTime } from "@/lib/dates";
import { fieldErrors, parseNumberInput, type FieldErrors } from "@/lib/forms";
import { he } from "@/lib/i18n/he";

export type ProfileInput = {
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
};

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

/** Parses the settings form: the values, or an error for each field that needs fixing. */
export function parseProfileForm(
  formData: FormData,
): { input: ProfileInput; errors?: undefined } | { input?: undefined; errors: FieldErrors } {
  const t = he.settings;
  const display_name = String(formData.get("display_name") ?? "")
    .trim()
    .slice(0, 80);
  const timezone = String(formData.get("timezone") ?? "");
  const weekStart = Number(formData.get("week_start"));
  const focus = wholeNumber(formData, "focus_limit", t.focusLimit, 1, 50);
  const stuck = wholeNumber(formData, "stuck_days", t.stuckDays, 1, 365);
  const parking = wholeNumber(formData, "parking_days", t.parkingDays, 0, 90);
  const active = wholeNumber(formData, "active_limit", t.activeLimit, 1, 50);
  const w = he.planning.workHours;
  const workStart = String(formData.get("work_start") ?? "09:00");
  const workEnd = String(formData.get("work_end") ?? "18:00");
  const startOk = isTimeOfDay(workStart);
  const endOk = isTimeOfDay(workEnd);
  const errors = fieldErrors({
    display_name: display_name ? null : he.forms.required(t.displayName),
    timezone: isValidTimeZone(timezone) ? null : t.invalidValues,
    week_start:
      Number.isInteger(weekStart) && weekStart >= 0 && weekStart <= 6 ? null : t.invalidValues,
    focus_limit: focus.error,
    stuck_days: stuck.error,
    parking_days: parking.error,
    active_limit: active.error,
    work_start: startOk ? null : w.invalidTime(w.start),
    work_end: !endOk
      ? w.invalidTime(w.end)
      : startOk && shortTime(workEnd) <= shortTime(workStart)
        ? w.endAfterStart
        : null,
  });
  if (Object.keys(errors).length) return { errors };
  return {
    input: {
      display_name,
      timezone,
      week_start: weekStart,
      focus_limit: focus.value,
      stuck_days: stuck.value,
      parking_days: parking.value,
      parking_score_unlock: formData.get("parking_score_unlock") === "on",
      active_limit: active.value,
      weekly_email: formData.get("weekly_email") === "on",
      work_start: shortTime(workStart),
      work_end: shortTime(workEnd),
    },
  };
}
