import { describe, expect, it } from "vitest";
import {
  compareTasks,
  parsePlanFields,
  quickDayDate,
  quickDayOf,
  scheduleLabel,
} from "@/lib/planning";
import {
  formatDate,
  isTimeOfDay,
  localDateTimeInstant,
  minutesToTime,
  timeToMinutes,
} from "@/lib/dates";

const fd = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

describe("task planning fields (stage 9a)", () => {
  it("parses empty fields as not set", () => {
    expect(parsePlanFields(fd({}))).toEqual({
      fields: { urgency: null, scheduled_on: null, scheduled_at: null, duration_min: null },
    });
  });

  it("parses a full plan", () => {
    expect(
      parsePlanFields(
        fd({
          urgency: "urgent",
          scheduled_on: "2026-12-16",
          scheduled_at: "09:30",
          duration_min: "60",
        }),
      ),
    ).toEqual({
      fields: {
        urgency: "urgent",
        scheduled_on: "2026-12-16",
        scheduled_at: "09:30",
        duration_min: 60,
      },
    });
  });

  it("rejects bad values and an hour without a day", () => {
    expect(parsePlanFields(fd({ urgency: "now!" }))).toHaveProperty("error");
    expect(parsePlanFields(fd({ duration_min: "2" }))).toHaveProperty("error");
    expect(parsePlanFields(fd({ duration_min: "abc" }))).toHaveProperty("error");
    expect(parsePlanFields(fd({ scheduled_on: "2026-02-30" }))).toHaveProperty("error");
    expect(
      parsePlanFields(fd({ scheduled_on: "2026-12-16", scheduled_at: "25:00" })),
    ).toHaveProperty("error");
    expect(parsePlanFields(fd({ scheduled_at: "09:00" }))).toEqual({
      error: "כדי לקבוע שעה צריך לבחור יום.",
    });
  });

  it("quick day choices: today, tomorrow, end of this week", () => {
    // 16.12.2026 is a Wednesday. Week starts Sunday (0) → ends Saturday 19.12.
    expect(quickDayDate("today", "2026-12-16", 0)).toBe("2026-12-16");
    expect(quickDayDate("tomorrow", "2026-12-16", 0)).toBe("2026-12-17");
    expect(quickDayDate("week", "2026-12-16", 0)).toBe("2026-12-19");
    // Week starts Monday (1) → ends Sunday 20.12
    expect(quickDayDate("week", "2026-12-16", 1)).toBe("2026-12-20");
    // On the last day of the week, "this week" is today
    expect(quickDayDate("week", "2026-12-19", 0)).toBe("2026-12-19");
    expect(quickDayOf("2026-12-17", "2026-12-16", 0)).toBe("tomorrow");
    expect(quickDayOf("2027-01-05", "2026-12-16", 0)).toBe("date");
    expect(quickDayOf(null, "2026-12-16", 0)).toBeNull();
  });

  it("orders by urgency, then day and hour", () => {
    const t = (id: string, over: Partial<Parameters<typeof compareTasks>[0]>) => ({
      id,
      urgency: null,
      scheduled_on: null,
      scheduled_at: null,
      created_at: "2026-12-01T00:00:00Z",
      ...over,
    });
    const list = [
      t("general", { urgency: "general" }),
      t("plain", {}),
      t("urgent-late", { urgency: "urgent", scheduled_on: "2026-12-16", scheduled_at: "15:00" }),
      t("urgent-early", { urgency: "urgent", scheduled_on: "2026-12-16", scheduled_at: "08:00" }),
      t("medium", { urgency: "medium" }),
    ];
    expect(list.sort(compareTasks).map((x) => x.id)).toEqual([
      "urgent-early",
      "urgent-late",
      "medium",
      "plain",
      "general",
    ]);
  });

  it("labels the planned day and hour", () => {
    const today = "2026-12-16";
    expect(
      scheduleLabel({ scheduled_on: today, scheduled_at: "09:30:00" }, today, formatDate),
    ).toBe("לביצוע היום · בשעה 09:30");
    expect(
      scheduleLabel({ scheduled_on: "2026-12-17", scheduled_at: null }, today, formatDate),
    ).toBe("לביצוע מחר");
    expect(
      scheduleLabel({ scheduled_on: "2026-12-25", scheduled_at: null }, today, formatDate),
    ).toBe("לביצוע: 25.12.2026");
    expect(scheduleLabel({ scheduled_on: null, scheduled_at: null }, today, formatDate)).toBeNull();
  });
});

describe("times of day", () => {
  it("converts and validates", () => {
    expect(timeToMinutes("09:30:00")).toBe(570);
    expect(minutesToTime(570)).toBe("09:30");
    expect(minutesToTime(1445)).toBe("00:05");
    expect(isTimeOfDay("23:59")).toBe(true);
    expect(isTimeOfDay("24:00")).toBe(false);
  });

  it("finds the instant of a local date and time, across DST", () => {
    // Israel: winter UTC+2, summer UTC+3 (DST starts Friday 27.3.2026)
    expect(localDateTimeInstant("2026-12-16", "09:00", "Asia/Jerusalem").toISOString()).toBe(
      "2026-12-16T07:00:00.000Z",
    );
    expect(localDateTimeInstant("2026-07-01", "09:00", "Asia/Jerusalem").toISOString()).toBe(
      "2026-07-01T06:00:00.000Z",
    );
    expect(localDateTimeInstant("2026-03-27", "09:00", "Asia/Jerusalem").toISOString()).toBe(
      "2026-03-27T06:00:00.000Z",
    );
  });
});
