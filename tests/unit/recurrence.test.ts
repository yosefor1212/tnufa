import { describe, expect, it } from "vitest";
import {
  nextDate,
  nextOccurrence,
  parseRecurrence,
  type Recurrence,
} from "@/lib/planning/recurrence";
import { parseRecurrenceFields, recurrenceLabel } from "@/lib/planning/recurrence-form";
import { parseTaskKind } from "@/lib/planning/kind";

const base = (over: Partial<Recurrence>): Recurrence => ({
  freq: "daily",
  interval: 1,
  weekdays: [],
  monthDay: null,
  times: [],
  anchor: "2026-12-15", // a Tuesday
  template: { title: "t", urgency: null, duration_min: null, remind: null },
  ...over,
});

describe("recurring tasks (11a)", () => {
  it("daily and every N days", () => {
    expect(nextDate(base({}), "2026-12-15")).toBe("2026-12-16");
    expect(nextDate(base({ interval: 3 }), "2026-12-30")).toBe("2027-01-02");
  });

  it("weekly on chosen days, and every other week", () => {
    const sunTue = base({ freq: "weekly", weekdays: [0, 2] });
    expect(nextDate(sunTue, "2026-12-15")).toBe("2026-12-20"); // Tue → Sun
    expect(nextDate(sunTue, "2026-12-20")).toBe("2026-12-22"); // Sun → Tue
    expect(nextDate(base({ freq: "weekly" }), "2026-12-15")).toBe("2026-12-22"); // the start's weekday
    const biweekly = base({ freq: "weekly", interval: 2, weekdays: [2, 4] });
    expect(nextDate(biweekly, "2026-12-15")).toBe("2026-12-17"); // Thu, same week
    expect(nextDate(biweekly, "2026-12-17")).toBe("2026-12-29"); // skips a week
  });

  it("monthly on a day, short months use their last day", () => {
    expect(nextDate(base({ freq: "monthly" }), "2026-12-15")).toBe("2027-01-15");
    const on31 = base({ freq: "monthly", monthDay: 31, anchor: "2027-01-31" });
    expect(nextDate(on31, "2027-01-31")).toBe("2027-02-28");
    expect(nextDate(on31, "2027-02-28")).toBe("2027-03-31");
    expect(nextDate(base({ freq: "monthly", monthDay: 20 }), "2026-12-15")).toBe("2026-12-20");
    const quarterly = base({ freq: "monthly", interval: 3 });
    expect(nextDate(quarterly, "2026-12-15")).toBe("2027-03-15");
  });

  it("yearly, including 29 February", () => {
    expect(nextDate(base({ freq: "yearly" }), "2026-12-15")).toBe("2027-12-15");
    const leap = base({ freq: "yearly", anchor: "2028-02-29" });
    expect(nextDate(leap, "2028-02-29")).toBe("2029-02-28");
    expect(nextDate(base({ freq: "yearly", interval: 2 }), "2026-12-15")).toBe("2028-12-15");
  });

  it("several times a day, then the next day at the first time", () => {
    const meds = base({ times: ["20:00", "08:00", "14:00"] });
    expect(nextOccurrence(meds, { date: "2026-12-15", time: "08:00:00" })).toEqual({
      date: "2026-12-15",
      time: "14:00",
    });
    expect(nextOccurrence(meds, { date: "2026-12-15", time: "20:00" })).toEqual({
      date: "2026-12-16",
      time: "08:00",
    });
    expect(nextOccurrence(base({}), { date: "2026-12-15", time: "09:30" })).toEqual({
      date: "2026-12-16",
      time: "09:30",
    });
  });

  it("reads stored rules safely", () => {
    expect(parseRecurrence(null)).toBeNull();
    expect(
      parseRecurrence({ freq: "hourly", anchor: "2026-12-15", template: { title: "x" } }),
    ).toBeNull();
    const r = parseRecurrence({
      freq: "weekly",
      interval: 0,
      weekdays: [1, 1, 9],
      times: ["25:00", "08:00"],
      anchor: "2026-12-15",
      template: { title: "x" },
    });
    expect(r).toMatchObject({ interval: 1, weekdays: [1], times: ["08:00"] });
  });
});

describe("repeat fields of a task form (11a)", () => {
  const template = { title: "t", urgency: null, duration_min: null, remind: null };
  const form = (entries: [string, string][]) => {
    const fd = new FormData();
    for (const [k, v] of entries) fd.append(k, v);
    return fd;
  };
  it("no repeat → null; a weekly rule with days and times", () => {
    expect(parseRecurrenceFields(form([]), "new", "2026-12-15", template)).toEqual({ rule: null });
    const res = parseRecurrenceFields(
      form([
        ["repeat", "weekly"],
        ["repeat_every", "2"],
        ["repeat_days_shown", "1"],
        ["repeat_days", "4"],
        ["repeat_days", "0"],
        ["repeat_times", "20:00, 8:00"],
      ]),
      "new",
      "2026-12-15",
      template,
    );
    expect(res).toMatchObject({
      rule: { freq: "weekly", interval: 2, weekdays: [0, 4], times: ["08:00", "20:00"] },
    });
  });
  it("errors point at their field", () => {
    expect(
      parseRecurrenceFields(
        form([
          ["repeat", "daily"],
          ["repeat_every", "0"],
        ]),
        "x",
        "2026-12-15",
        template,
      ),
    ).toMatchObject({ field: "repeat-every-x" });
    expect(
      parseRecurrenceFields(
        form([
          ["repeat", "weekly"],
          ["repeat_days_shown", "1"],
        ]),
        "x",
        "2026-12-15",
        template,
      ),
    ).toMatchObject({ field: "repeat-days-x" });
    expect(
      parseRecurrenceFields(
        form([
          ["repeat", "monthly"],
          ["repeat_month_day", "32"],
        ]),
        "x",
        "2026-12-15",
        template,
      ),
    ).toMatchObject({ field: "repeat-month-day-x" });
    expect(
      parseRecurrenceFields(
        form([
          ["repeat", "daily"],
          ["repeat_times", "בבוקר"],
        ]),
        "x",
        "2026-12-15",
        template,
      ),
    ).toMatchObject({ field: "repeat-times-x" });
  });
  it("labels the rule in Hebrew", () => {
    expect(recurrenceLabel(base({}))).toBe("כל יום");
    expect(recurrenceLabel(base({ interval: 2 }))).toBe("כל יומיים");
    expect(recurrenceLabel(base({ freq: "weekly", weekdays: [2, 0] }))).toBe("כל שבוע בימים א, ג");
    expect(recurrenceLabel(base({ freq: "monthly", monthDay: 15 }))).toBe("כל חודש ב־15 בחודש");
    expect(recurrenceLabel(base({ freq: "yearly" }))).toBe("כל שנה ב־15.12");
    expect(recurrenceLabel(base({ times: ["08:00", "20:00"] }))).toBe("כל יום · 2 פעמים ביום");
  });
});

describe("task kind (11b)", () => {
  it("reads the form's kind", () => {
    expect(parseTaskKind("meeting")).toBe("meeting");
    expect(parseTaskKind("party")).toBe("task");
    expect(parseTaskKind(null)).toBe("task");
  });
});
