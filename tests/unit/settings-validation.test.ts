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
};

describe("settings form", () => {
  it("accepts valid values", () => {
    expect(parseProfileForm(form(valid))).toEqual({
      display_name: "יוסי",
      timezone: "Asia/Jerusalem",
      week_start: 0,
      focus_limit: 3,
      stuck_days: 14,
      parking_days: 7,
      parking_score_unlock: true,
      active_limit: 3,
      weekly_email: false,
    });
  });

  it("rejects bad values", () => {
    expect(parseProfileForm(form({ ...valid, timezone: "Nowhere/City" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, week_start: "7" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, stuck_days: "0" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, focus_limit: "2.5" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, display_name: "   " }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, parking_days: "91" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, active_limit: "0" }))).toBeNull();
  });

  it("parking: 0 days is allowed, and an unticked box turns the score rule off", () => {
    const unticked: Record<string, string> = { ...valid, parking_days: "0" };
    delete unticked.parking_score_unlock;
    expect(parseProfileForm(form(unticked))).toMatchObject({
      parking_days: 0,
      parking_score_unlock: false,
    });
  });
});
