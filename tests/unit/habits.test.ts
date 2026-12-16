import { describe, expect, it } from "vitest";
import {
  MAP_WEEKS,
  dueDates,
  habitStats,
  nextOccurrence,
  recurrenceLabel,
  parseRecurrence,
  yearMap,
  type Recurrence,
} from "@/lib/planning";

const rule = (patch: Partial<Recurrence>): Recurrence => ({
  freq: "daily",
  interval: 1,
  weekdays: [],
  monthDay: null,
  times: [],
  anchor: "2026-12-01",
  template: { title: "ריצה", urgency: null, duration_min: null, remind: null },
  habit: true,
  ...patch,
});

const days = (list: string[]) => new Map(list.map((d) => [d, 1]));

describe("habits", () => {
  it("keeps the habit flag in the rule", () => {
    expect(parseRecurrence(rule({}))?.habit).toBe(true);
    expect(parseRecurrence(rule({ habit: undefined }))?.habit).toBeUndefined();
  });

  it("lists the due dates up to today", () => {
    expect(dueDates(rule({}), "2026-12-04")).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
    ]);
    // Tuesday and Thursday; Dec 1 2026 is a Tuesday
    expect(dueDates(rule({ freq: "weekly", weekdays: [2, 4] }), "2026-12-10")).toEqual([
      "2026-12-01",
      "2026-12-03",
      "2026-12-08",
      "2026-12-10",
    ]);
    // the anchor isn't one of the days: it doesn't count
    expect(
      dueDates(rule({ freq: "weekly", weekdays: [4], anchor: "2026-12-01" }), "2026-12-10"),
    ).toEqual(["2026-12-03", "2026-12-10"]);
  });

  it("counts the streak back from the latest due date; today doesn't break it", () => {
    const done = days(["2026-12-01", "2026-12-03", "2026-12-04", "2026-12-05"]);
    const s = habitStats(rule({}), done, "2026-12-06");
    expect(s).toMatchObject({
      current: 3,
      best: 3,
      due: 6,
      done: 4,
      dueToday: true,
      doneToday: false,
    });
    expect(habitStats(rule({}), new Map([...done, ["2026-12-06", 1]]), "2026-12-06").current).toBe(
      4,
    );
    // a missed day breaks it
    expect(habitStats(rule({}), done, "2026-12-07").current).toBe(0);
    expect(habitStats(rule({}), done, "2026-12-07").best).toBe(3);
  });

  it("weekly habits count their own days only", () => {
    const r = rule({ freq: "weekly", weekdays: [2, 4] });
    const s = habitStats(r, days(["2026-12-01", "2026-12-03", "2026-12-08"]), "2026-12-09");
    expect(s.current).toBe(3);
    expect(s.dueToday).toBe(false);
  });

  it("several times a day: a day counts once it reaches the target", () => {
    const r = rule({ perDay: 3 });
    const counts = new Map([
      ["2026-12-01", 3],
      ["2026-12-02", 3],
      ["2026-12-03", 2],
      ["2026-12-04", 1],
    ]);
    const s = habitStats(r, counts, "2026-12-04");
    expect(s).toMatchObject({ unit: "day", current: 0, best: 2, doneToday: false });
    expect(s.progress).toEqual({ count: 1, target: 3 });
    // hours count too: two hours = twice a day
    expect(habitStats(rule({ times: ["08:00", "20:00"] }), counts, "2026-12-02").current).toBe(2);
  });

  it("a weekly target counts weeks; this week doesn't break the streak", () => {
    // weeks from Sunday; Dec 1 2026 is a Tuesday
    const r = rule({ perWeek: 2 });
    const counts = days(["2026-12-01", "2026-12-03", "2026-12-07", "2026-12-10", "2026-12-14"]);
    const s = habitStats(r, counts, "2026-12-15", 0);
    expect(s).toMatchObject({ unit: "week", current: 2, best: 2, due: 3, done: 2 });
    expect(s.progress).toEqual({ count: 1, target: 2 });
    expect(s.dueToday).toBe(true);
    // a week below the target breaks it
    expect(
      habitStats(r, days(["2026-12-01", "2026-12-03", "2026-12-07"]), "2026-12-15").current,
    ).toBe(0);
  });

  it("reads perDay and perWeek from the stored rule (perWeek only on a daily rule)", () => {
    expect(parseRecurrence(rule({ perDay: 3 }))?.perDay).toBe(3);
    expect(parseRecurrence(rule({ perDay: 1 }))?.perDay).toBeUndefined();
    expect(parseRecurrence(rule({ perWeek: 3 }))?.perWeek).toBe(3);
    expect(parseRecurrence(rule({ freq: "weekly", perWeek: 3 }))?.perWeek).toBeUndefined();
  });

  it("several times a day stays on the day until it's done enough", () => {
    const r = rule({ perDay: 3 });
    const now = { date: "2026-12-01", time: null };
    expect(nextOccurrence(r, now, 1)).toEqual({ date: "2026-12-01", time: null });
    expect(nextOccurrence(r, now, 3)).toEqual({ date: "2026-12-02", time: null });
    expect(nextOccurrence(r, now)).toEqual({ date: "2026-12-02", time: null });
  });

  it("labels: times a day and a week", () => {
    expect(recurrenceLabel(rule({ perDay: 3 }))).toBe("כל יום · 3 פעמים ביום");
    expect(recurrenceLabel(rule({ perWeek: 3 }))).toBe("3 פעמים בשבוע");
    expect(recurrenceLabel(rule({ perWeek: 1 }))).toBe("פעם בשבוע");
  });

  it("the yearly map: 53 weeks of 7 days, today in the last column", () => {
    const map = yearMap(new Map([["2026-12-15", 2]]), "2026-12-15", 0);
    expect(map).toHaveLength(MAP_WEEKS);
    expect(map.every((w) => w.length === 7)).toBe(true);
    const last = map.at(-1)!;
    expect(last[0].date).toBe("2026-12-13"); // Sunday
    expect(last.find((c) => c.date === "2026-12-15")?.count).toBe(2);
    expect(last.at(-1)).toMatchObject({ date: "2026-12-19", future: true });
  });
});
