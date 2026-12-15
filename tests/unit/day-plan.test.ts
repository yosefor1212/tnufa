import { describe, expect, it } from "vitest";
import {
  defaultPlanOrder,
  moveInOrder,
  parsePlanSubmission,
  planDay,
  slotLabel,
  type PlanTask,
} from "@/lib/planning";

const task = (id: string, over: Partial<PlanTask> = {}): PlanTask => ({
  id,
  urgency: null,
  durationMin: null,
  fixedAt: null,
  ...over,
});
const hours = { workStart: "09:00", workEnd: "18:00", nowMinutes: null };
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

describe("defaultPlanOrder", () => {
  it("urgent first, short in a row, long after, general last; fixed tasks are left out", () => {
    const tasks = [
      task("general", { urgency: "general", durationMin: 15 }),
      task("long", { durationMin: 120 }),
      task("short", { durationMin: 15 }),
      task("fixed", { fixedAt: "10:00" }),
      task("urgent", { urgency: "urgent", durationMin: 60 }),
      task("no-length"),
    ];
    expect(defaultPlanOrder(tasks)).toEqual(["urgent", "short", "no-length", "long", "general"]);
  });
});

describe("planDay", () => {
  it("lays tasks one after another from the start of the working day", () => {
    const tasks = [task("a", { durationMin: 60 }), task("b")];
    const plan = planDay(tasks, ["a", "b"], hours);
    expect(plan.slots.map(slotLabel)).toEqual(["09:00–10:00", "10:00–10:30"]);
    expect(plan.overflow).toEqual([]);
  });

  it("keeps a fixed hour and skips around it", () => {
    const tasks = [
      task("fixed", { fixedAt: "09:30", durationMin: 60 }),
      task("a", { durationMin: 45 }),
      task("b"),
    ];
    const plan = planDay(tasks, ["a", "b"], hours);
    expect(plan.slots.map((s) => [s.id, slotLabel(s), s.fixed])).toEqual([
      ["fixed", "09:30–10:30", true],
      ["a", "10:30–11:15", false],
      ["b", "11:15–11:45", false],
    ]);
  });

  it("starts from now (rounded up to 5 minutes) once the day has started", () => {
    const plan = planDay([task("a")], ["a"], { ...hours, nowMinutes: 13 * 60 + 2 });
    expect(slotLabel(plan.slots[0])).toBe("13:05–13:35");
  });

  it("what doesn't fit before the end of the day goes to overflow", () => {
    const tasks = [task("a", { durationMin: 180 }), task("b", { durationMin: 60 })];
    const plan = planDay(tasks, ["a", "b"], { ...hours, workStart: "15:00" });
    expect(plan.slots.map((s) => s.id)).toEqual(["a"]);
    expect(plan.overflow).toEqual(["b"]);
  });
});

describe("moveInOrder", () => {
  it("swaps with the neighbour, and stays put at the edges", () => {
    expect(moveInOrder(["a", "b", "c"], "b", -1)).toEqual(["b", "a", "c"]);
    expect(moveInOrder(["a", "b", "c"], "b", 1)).toEqual(["a", "c", "b"]);
    expect(moveInOrder(["a", "b"], "a", -1)).toEqual(["a", "b"]);
    expect(moveInOrder(["a", "b"], "x", 1)).toEqual(["a", "b"]);
  });
});

describe("parsePlanSubmission", () => {
  it("reads a valid plan", () => {
    const raw = JSON.stringify([
      { id: uuid(1), at: "09:00" },
      { id: uuid(2), at: "13:30" },
    ]);
    expect(parsePlanSubmission(raw)).toEqual([
      { id: uuid(1), at: "09:00" },
      { id: uuid(2), at: "13:30" },
    ]);
  });

  it("refuses anything off", () => {
    expect(parsePlanSubmission(null)).toBeNull();
    expect(parsePlanSubmission("not json")).toBeNull();
    expect(parsePlanSubmission("[]")).toBeNull();
    expect(parsePlanSubmission(JSON.stringify([{ id: "x", at: "09:00" }]))).toBeNull();
    expect(parsePlanSubmission(JSON.stringify([{ id: uuid(1), at: "25:00" }]))).toBeNull();
    expect(
      parsePlanSubmission(
        JSON.stringify([
          { id: uuid(1), at: "09:00" },
          { id: uuid(1), at: "10:00" },
        ]),
      ),
    ).toBeNull();
  });
});
