import { describe, expect, it } from "vitest";
import { goalStatus } from "@/features/items/goals";
import { numberInside, parseNumberInput } from "@/lib/forms";
import { isOverdue } from "@/lib/dates";

const none = {
  goal_text: null,
  goal_target: null,
  goal_current: null,
  goal_unit: null,
  goal_due_on: null,
  goal_note: null,
};

describe("goalStatus", () => {
  it("no goal text = no goal", () => {
    expect(goalStatus(none, "2026-12-14")).toBeNull();
  });

  it("progress toward a numeric target, capped at 100%", () => {
    const g = goalStatus(
      { ...none, goal_text: "10 לקוחות", goal_target: 10, goal_current: 4, goal_unit: "לקוחות" },
      "2026-12-14",
    );
    expect(g).toMatchObject({ percent: 40, reached: false, unit: "לקוחות" });
    expect(
      goalStatus({ ...none, goal_text: "x", goal_target: 10, goal_current: 12 }, "2026-12-14"),
    ).toMatchObject({ percent: 100, reached: true });
  });

  it("a text-only goal has no percentage", () => {
    expect(goalStatus({ ...none, goal_text: "השקה" }, "2026-12-14")?.percent).toBeNull();
  });

  it("overdue only after the due day, and never once reached", () => {
    const base = {
      ...none,
      goal_text: "x",
      goal_target: 10,
      goal_current: 3,
      goal_due_on: "2026-12-13",
    };
    expect(goalStatus(base, "2026-12-13")?.overdue).toBe(false);
    expect(goalStatus(base, "2026-12-14")?.overdue).toBe(true);
    expect(goalStatus({ ...base, goal_current: 10 }, "2026-12-14")?.overdue).toBe(false);
  });
});

describe("parseGoalNumber / isOverdue", () => {
  it("parses numbers with commas, empty is null", () => {
    expect(parseNumberInput("1,500")).toEqual({ ok: true, value: 1500 });
    expect(parseNumberInput(" 2.5 ")).toEqual({ ok: true, value: 2.5 });
    expect(parseNumberInput("2,5")).toEqual({ ok: true, value: 2.5 });
    expect(parseNumberInput("")).toEqual({ ok: true, value: null });
    expect(parseNumberInput("abc")).toEqual({ ok: false, suggestion: null });
    // the reported case: a number written with words → not saved, the number is offered
    expect(parseNumberInput("25 לידים פוטנציאליים")).toEqual({ ok: false, suggestion: 25 });
    expect(numberInside("בערך 3.5 אלף")).toBe(3.5);
  });

  it("a due date is overdue from the next day", () => {
    expect(isOverdue("2026-12-13", "2026-12-14")).toBe(true);
    expect(isOverdue("2026-12-14", "2026-12-14")).toBe(false);
    expect(isOverdue(null, "2026-12-14")).toBe(false);
  });
});
