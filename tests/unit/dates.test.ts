import { describe, expect, it } from "vitest";
import {
  formatPeriodDates,
  isLocalDate,
  periodInstants,
  periodRange,
  shiftPeriod,
  startOfDayInstant,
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

describe("report periods", () => {
  it("week starts on Sunday by default and on Monday when set", () => {
    // 14.12.2026 is a Monday
    expect(periodRange("week", "2026-12-14", 0)).toEqual({
      start: "2026-12-13",
      end: "2026-12-19",
    });
    expect(periodRange("week", "2026-12-13", 0)).toEqual({
      start: "2026-12-13",
      end: "2026-12-19",
    });
    expect(periodRange("week", "2026-12-14", 1)).toEqual({
      start: "2026-12-14",
      end: "2026-12-20",
    });
    expect(formatPeriodDates("week", "2026-12-14", 0)).toBe("13.12–19.12.2026");
  });

  it("month, year and leap February", () => {
    expect(periodRange("month", "2028-02-10", 0)).toEqual({
      start: "2028-02-01",
      end: "2028-02-29",
    });
    expect(periodRange("year", "2026-06-01", 0)).toEqual({
      start: "2026-01-01",
      end: "2026-12-31",
    });
  });

  it("moves back and forward across month and year boundaries", () => {
    expect(shiftPeriod("month", "2026-01-31", -1, 0)).toBe("2025-12-01");
    expect(shiftPeriod("week", "2026-12-30", 1, 0)).toBe("2027-01-03");
    expect(shiftPeriod("day", "2026-12-31", 1, 0)).toBe("2027-01-01");
    expect(shiftPeriod("year", "2026-05-05", -1, 0)).toBe("2025-01-01");
  });

  it("a task completed at 23:30 Israel time falls inside that day (acceptance test 5)", () => {
    const { from, to } = periodInstants("day", "2026-12-14", 0, "Asia/Jerusalem");
    expect(from).toBe("2026-12-13T22:00:00.000Z");
    expect(to).toBe("2026-12-14T22:00:00.000Z");
    const done = "2026-12-14T21:30:00.000Z"; // 23:30 in Israel
    expect(done >= from && done < to).toBe(true);
  });

  it("handles daylight saving time", () => {
    // Israel summer time (UTC+3)
    expect(startOfDayInstant("2026-07-01", "Asia/Jerusalem").toISOString()).toBe(
      "2026-06-30T21:00:00.000Z",
    );
    expect(startOfDayInstant("2026-12-14", "America/New_York").toISOString()).toBe(
      "2026-12-14T05:00:00.000Z",
    );
  });

  it("validates YYYY-MM-DD", () => {
    expect(isLocalDate("2026-12-14")).toBe(true);
    expect(isLocalDate("2026-02-30")).toBe(false);
    expect(isLocalDate("14.12.2026")).toBe(false);
  });
});
