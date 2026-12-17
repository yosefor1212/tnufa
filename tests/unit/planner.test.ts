import { describe, expect, it } from "vitest";
import { buildPlanPeriod, type PlanTask } from "@/features/planner/logic";

const task = (id: string, over: Partial<PlanTask> = {}): PlanTask => ({
  id,
  title: `משימה ${id}`,
  itemId: "i1",
  itemName: "פריט",
  scheduledOn: null,
  dueOn: null,
  durationMin: null,
  urgency: null,
  ...over,
});

// Sunday 2026-12-20 to Saturday 2026-12-26
const week = { start: "2026-12-20", end: "2026-12-26", today: "2026-12-21" };

describe("buildPlanPeriod", () => {
  it("lays planned tasks on their days and adds up the minutes", () => {
    const plan = buildPlanPeriod({
      ...week,
      keepEmptyDays: true,
      tasks: [
        task("a", { scheduledOn: "2026-12-22", durationMin: 30 }),
        task("b", { scheduledOn: "2026-12-22", durationMin: 45 }),
        task("c", { scheduledOn: "2026-12-24" }),
      ],
    });
    expect(plan.days).toHaveLength(7);
    const tuesday = plan.days.find((d) => d.date === "2026-12-22");
    expect(tuesday?.planned.map((t) => t.id)).toEqual(["a", "b"]);
    expect(tuesday?.minutes).toBe(75);
    expect(plan.totalPlanned).toBe(3);
    expect(plan.totalMinutes).toBe(75);
    expect(plan.unplanned).toEqual([]);
  });

  it("shows a task due on a day when it has no planned day yet, and offers it for placing", () => {
    const plan = buildPlanPeriod({
      ...week,
      keepEmptyDays: true,
      tasks: [task("d", { dueOn: "2026-12-23" })],
    });
    expect(plan.days.find((d) => d.date === "2026-12-23")?.due.map((t) => t.id)).toEqual(["d"]);
    expect(plan.unplanned.map((t) => t.id)).toEqual(["d"]);
  });

  it("puts late tasks first, then those due in the period, then the rest", () => {
    const plan = buildPlanPeriod({
      ...week,
      keepEmptyDays: true,
      tasks: [
        task("none"),
        task("inPeriod", { dueOn: "2026-12-25" }),
        task("late", { dueOn: "2026-12-10" }),
      ],
    });
    expect(plan.unplanned.map((t) => t.id)).toEqual(["late", "inPeriod", "none"]);
  });

  it("a month keeps only the days that have something", () => {
    const plan = buildPlanPeriod({
      start: "2026-12-01",
      end: "2026-12-31",
      today: "2026-12-21",
      keepEmptyDays: false,
      tasks: [task("a", { scheduledOn: "2026-12-05" }), task("b", { dueOn: "2026-12-30" })],
    });
    expect(plan.days.map((d) => d.date)).toEqual(["2026-12-05", "2026-12-30"]);
  });
});
