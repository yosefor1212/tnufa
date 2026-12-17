import { describe, expect, it } from "vitest";
import { change, comparePeriods } from "@/features/reports/compare";

describe("change", () => {
  it("measures the difference and the percent against the previous period", () => {
    expect(change(12, 8)).toEqual({
      current: 12,
      previous: 8,
      delta: 4,
      percent: 50,
      direction: "up",
    });
    expect(change(3, 6)).toMatchObject({ delta: -3, percent: -50, direction: "down" });
    expect(change(5, 5)).toMatchObject({ delta: 0, percent: 0, direction: "same" });
  });

  it("has no percent when the previous period had nothing", () => {
    expect(change(4, 0)).toMatchObject({ delta: 4, percent: null, direction: "up" });
    expect(change(0, 0)).toMatchObject({ percent: null, direction: "same" });
  });
});

describe("comparePeriods", () => {
  it("compares done, late and focus minutes", () => {
    const c = comparePeriods(
      { done: 10, late: 1, focusMinutes: 90 },
      { done: 5, late: 3, focusMinutes: 90 },
    );
    expect(c.done.direction).toBe("up");
    expect(c.late.direction).toBe("down");
    expect(c.focusMinutes.direction).toBe("same");
  });
});
