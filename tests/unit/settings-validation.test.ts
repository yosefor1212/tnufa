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
};

describe("settings form", () => {
  it("accepts valid values", () => {
    expect(parseProfileForm(form(valid))).toEqual({
      display_name: "יוסי",
      timezone: "Asia/Jerusalem",
      week_start: 0,
      focus_limit: 3,
      stuck_days: 14,
    });
  });

  it("rejects bad values", () => {
    expect(parseProfileForm(form({ ...valid, timezone: "Nowhere/City" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, week_start: "7" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, stuck_days: "0" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, focus_limit: "2.5" }))).toBeNull();
    expect(parseProfileForm(form({ ...valid, display_name: "   " }))).toBeNull();
  });
});
