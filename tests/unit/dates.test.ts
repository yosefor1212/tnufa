import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatLongDate,
  formatShortDate,
  isValidTimeZone,
  todayIn,
  toLocalDate,
} from "@/lib/dates";

describe("dates", () => {
  it("23:30 Israel time is still the same day (acceptance 5)", () => {
    // 2026-12-14 23:30 in Israel (UTC+2) = 21:30 UTC
    expect(toLocalDate("2026-12-14T21:30:00Z", "Asia/Jerusalem")).toBe("2026-12-14");
    // 00:30 Israel = next day
    expect(toLocalDate("2026-12-14T22:30:00Z", "Asia/Jerusalem")).toBe("2026-12-15");
  });

  it("handles daylight saving time in Israel", () => {
    // 2026-07-01 23:30 IDT (UTC+3) = 20:30 UTC
    expect(toLocalDate("2026-07-01T20:30:00Z", "Asia/Jerusalem")).toBe("2026-07-01");
  });

  it("today depends on the user's time zone", () => {
    const now = new Date("2026-12-14T23:00:00Z");
    expect(todayIn("Asia/Jerusalem", now)).toBe("2026-12-15");
    expect(todayIn("America/New_York", now)).toBe("2026-12-14");
  });

  it("formats dates the Israeli way", () => {
    expect(formatDate("2026-12-05")).toBe("5.12.2026");
    expect(formatShortDate("2026-12-12")).toBe("12.12");
    expect(formatLongDate("2026-12-13")).toContain("ראשון");
    expect(formatDateTime("2026-12-14T21:30:00Z", "Asia/Jerusalem")).toBe("14.12.2026, 23:30");
  });

  it("validates time zones", () => {
    expect(isValidTimeZone("Asia/Jerusalem")).toBe(true);
    expect(isValidTimeZone("Mars/Base")).toBe(false);
  });
});
