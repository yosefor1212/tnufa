import { describe, expect, it } from "vitest";
import {
  MAP_WEEKS,
  dueDates,
  habitStats,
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
    const done = new Set(["2026-12-01", "2026-12-03", "2026-12-04", "2026-12-05"]);
    const s = habitStats(rule({}), done, "2026-12-06");
    expect(s).toMatchObject({
      current: 3,
      best: 3,
      due: 6,
      done: 4,
      dueToday: true,
      doneToday: false,
    });
    expect(habitStats(rule({}), new Set([...done, "2026-12-06"]), "2026-12-06").current).toBe(4);
    // a missed day breaks it
    expect(habitStats(rule({}), done, "2026-12-07").current).toBe(0);
    expect(habitStats(rule({}), done, "2026-12-07").best).toBe(3);
  });

  it("weekly habits count their own days only", () => {
    const r = rule({ freq: "weekly", weekdays: [2, 4] });
    const s = habitStats(r, new Set(["2026-12-01", "2026-12-03", "2026-12-08"]), "2026-12-09");
    expect(s.current).toBe(3);
    expect(s.dueToday).toBe(false);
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
