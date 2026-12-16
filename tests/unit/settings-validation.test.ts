import { describe, expect, it } from "vitest";
import { parseProfileForm } from "@/features/settings/validation";

function form(values: Record<string, string>): FormData {
  const fd = new FormData();
  Object.entries(values).forEach(([k, v]) => fd.set(k, v));
  return fd;
}

const valid = {
  display_name: "יוסי",
  timezone: "Asia/Jerusalem",
  week_start: "0",
  focus_limit: "3",
  stuck_days: "14",
  parking_days: "7",
  active_limit: "3",
  parking_score_unlock: "on",
  parking_shown: "1",
  weekly_email_shown: "1",
  work_start: "09:00",
  work_end: "18:00",
};

describe("settings form", () => {
  it("accepts valid values", () => {
    expect(parseProfileForm(form(valid)).input).toEqual({
      display_name: "יוסי",
      timezone: "Asia/Jerusalem",
      week_start: 0,
      focus_limit: 3,
      stuck_days: 14,
      parking_days: 7,
      parking_score_unlock: true,
      active_limit: 3,
      weekly_email: false,
      work_start: "09:00",
      work_end: "18:00",
    });
  });

  it("working hours: a time each, and the end after the start", () => {
    const parse = (over: Record<string, string>) => parseProfileForm(form({ ...valid, ...over }));
    expect(parse({ work_start: "08:30", work_end: "17:00" }).input).toMatchObject({
      work_start: "08:30",
      work_end: "17:00",
    });
    expect(parse({ work_start: "שמונה" }).errors).toEqual({
      work_start: 'בשדה "שעת התחלה" צריך שעה, למשל 09:00.',
    });
    expect(parse({ work_start: "18:00", work_end: "09:00" }).errors).toEqual({
      work_end: "שעת הסיום צריכה להיות אחרי שעת ההתחלה.",
    });
  });

  it("rejects bad values, each under its own field", () => {
    const errorsFor = (over: Record<string, string>) =>
      parseProfileForm(form({ ...valid, ...over })).errors;
    expect(errorsFor({ timezone: "Nowhere/City" })).toHaveProperty("timezone");
    expect(errorsFor({ week_start: "7" })).toHaveProperty("week_start");
    expect(errorsFor({ stuck_days: "0" })).toEqual({
      stuck_days: 'בשדה "אחרי כמה ימים בלי התקדמות להזכיר" כותבים מספר שלם בין 1 ל־365.',
    });
    expect(errorsFor({ focus_limit: "2.5" })).toHaveProperty("focus_limit");
    expect(errorsFor({ focus_limit: "3 מיזמים" })).toHaveProperty("focus_limit");
    expect(errorsFor({ display_name: "   " })).toEqual({
      display_name: 'צריך למלא את השדה "שם תצוגה".',
    });
    expect(errorsFor({ parking_days: "91", active_limit: "0" })).toHaveProperty("active_limit");
    expect(Object.keys(errorsFor({ parking_days: "91", active_limit: "0" }) ?? {})).toHaveLength(2);
  });

  it("17ז: a group's form saves only its own fields; one limit sets both columns", () => {
    expect(parseProfileForm(form({ active_limit: "4", stuck_days: "10" })).input).toEqual({
      active_limit: 4,
      focus_limit: 4,
      stuck_days: 10,
    });
    expect(parseProfileForm(form({ display_name: "דנה" })).input).toEqual({
      display_name: "דנה",
    });
    // a checkbox without its marker is left as it is; with it, unticked = off
    expect(parseProfileForm(form({ weekly_email_shown: "1" })).input).toEqual({
      weekly_email: false,
    });
    expect(parseProfileForm(form({})).input).toEqual({});
  });

  it("parking: 0 days is allowed, and an unticked box turns the score rule off", () => {
    const unticked: Record<string, string> = { ...valid, parking_days: "0" };
    delete unticked.parking_score_unlock;
    expect(parseProfileForm(form(unticked)).input).toMatchObject({
      parking_days: 0,
      parking_score_unlock: false,
    });
  });
});
