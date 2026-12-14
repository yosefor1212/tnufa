import { isValidTimeZone } from "@/lib/dates";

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
};

function intInRange(raw: FormDataEntryValue | null, min: number, max: number): number | null {
  const n = Number(raw);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Parses the settings form. Returns null when any value is invalid. */
export function parseProfileForm(formData: FormData): ProfileInput | null {
  const display_name = String(formData.get("display_name") ?? "")
    .trim()
    .slice(0, 80);
  const timezone = String(formData.get("timezone") ?? "");
  const week_start = intInRange(formData.get("week_start"), 0, 6);
  const focus_limit = intInRange(formData.get("focus_limit"), 1, 50);
  const stuck_days = intInRange(formData.get("stuck_days"), 1, 365);
  const parking_days = intInRange(formData.get("parking_days"), 0, 90);
  const active_limit = intInRange(formData.get("active_limit"), 1, 50);
  const parking_score_unlock = formData.get("parking_score_unlock") === "on";
  if (
    !display_name ||
    !isValidTimeZone(timezone) ||
    week_start === null ||
    focus_limit === null ||
    stuck_days === null ||
    parking_days === null ||
    active_limit === null
  ) {
    return null;
  }
  return {
    display_name,
    timezone,
    week_start,
    focus_limit,
    stuck_days,
    parking_days,
    parking_score_unlock,
    active_limit,
    weekly_email: formData.get("weekly_email") === "on",
  };
}
