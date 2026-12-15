import { describe, expect, it } from "vitest";
import {
  dayPartOf,
  greetingFor,
  groupByDayPart,
  progressSentence,
  streakDays,
} from "@/features/today/day-view";
import { goalPace, goalStatus } from "@/features/items/goals";
import type { TodayEntry } from "@/features/today/types";

const entry = (id: string, scheduled_at: string | null) =>
  ({
    task: { id, scheduled_at },
    itemId: "i",
    itemName: "x",
    selectedOn: "2026-12-16",
    assigneeName: null,
  }) as unknown as TodayEntry;

describe("Today design (9e)", () => {
  it("parts of the day", () => {
    expect(dayPartOf("08:30:00")).toBe("morning");
    expect(dayPartOf("12:00")).toBe("noon");
    expect(dayPartOf("16:59")).toBe("noon");
    expect(dayPartOf("17:00")).toBe("evening");
    expect(dayPartOf(null)).toBe("anytime");
    const groups = groupByDayPart([entry("a", null), entry("b", "18:00"), entry("c", "09:00")]);
    expect(groups.map((g) => [g.part, g.entries.map((e) => e.task.id)])).toEqual([
      ["morning", ["c"]],
      ["evening", ["b"]],
      ["anytime", ["a"]],
    ]);
  });

  it("greeting by the hour", () => {
    expect(greetingFor(8 * 60)).toBe("בוקר טוב");
    expect(greetingFor(13 * 60)).toBe("צהריים טובים");
    expect(greetingFor(19 * 60)).toBe("ערב טוב");
    expect(greetingFor(23 * 60)).toBe("לילה טוב");
  });

  it("streak: days in a row with a completed task, not broken before today ends", () => {
    const tz = "Asia/Jerusalem";
    const at = (d: string) => `${d}T10:00:00Z`;
    expect(
      streakDays([at("2026-12-16"), at("2026-12-15"), at("2026-12-14")], tz, "2026-12-16"),
    ).toBe(3);
    expect(streakDays([at("2026-12-15"), at("2026-12-14")], tz, "2026-12-16")).toBe(2);
    expect(streakDays([at("2026-12-16"), at("2026-12-14")], tz, "2026-12-16")).toBe(1);
    expect(streakDays([at("2026-12-13")], tz, "2026-12-16")).toBe(0);
  });

  it("progress sentence", () => {
    expect(progressSentence(0, 0)).toContain("עוד אין משימות");
    expect(progressSentence(0, 3)).toContain("מתחילים");
    expect(progressSentence(1, 3)).toContain("התחלה טובה");
    expect(progressSentence(2, 3)).toContain("יותר מחצי");
    expect(progressSentence(3, 3)).toContain("סגרת את היום");
  });

  it("goal pace", () => {
    const goal = (current: number, due: string | null) =>
      goalStatus(
        {
          goal_text: "100 לקוחות",
          goal_target: 100,
          goal_current: current,
          goal_unit: "",
          goal_due_on: due,
        },
        "2026-12-16",
      )!;
    // half the time passed (Dec 1 → Dec 31), 45% done: good (10% margin); 30%: behind
    expect(goalPace(goal(45, "2026-12-31"), "2026-12-01", "2026-12-16")).toBe("good");
    expect(goalPace(goal(30, "2026-12-31"), "2026-12-01", "2026-12-16")).toBe("behind");
    expect(goalPace(goal(30, null), "2026-12-01", "2026-12-16")).toBeNull();
    expect(goalPace(goal(100, "2026-12-31"), "2026-12-01", "2026-12-16")).toBeNull();
    expect(goalPace(goal(10, "2026-12-10"), "2026-12-01", "2026-12-16")).toBeNull(); // overdue
  });
});
