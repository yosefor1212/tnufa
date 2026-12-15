import { describe, expect, it } from "vitest";
import { nextUp } from "@/features/today/next-up";
import type { TodayEntry } from "@/features/today/types";
import type { TaskRow } from "@/types/database";

const entry = (id: string, task: Partial<TaskRow>): TodayEntry => ({
  task: {
    id,
    title: id,
    status: "open",
    scheduled_at: null,
    urgency: null,
    duration_min: null,
    ...task,
  } as TaskRow,
  itemId: "i",
  itemName: "פריט",
  selectedOn: "2026-12-15",
  assigneeName: null,
});

describe("nextUp (17ג)", () => {
  it("picks the next task by its hour, with the minutes until it", () => {
    const list = [
      entry("late", { scheduled_at: "17:00:00" }),
      entry("soon", { scheduled_at: "10:30:00" }),
      entry("free", { urgency: "urgent" }),
    ];
    expect(nextUp(list, 10 * 60)).toMatchObject({ entry: { task: { id: "soon" } }, startsIn: 30 });
  });

  it("a task running now (within its duration) is now", () => {
    const list = [entry("running", { scheduled_at: "09:45:00", duration_min: 30 })];
    expect(nextUp(list, 10 * 60)).toMatchObject({ startsIn: 0 });
  });

  it("without a coming hour: the most urgent", () => {
    const list = [
      entry("past", { scheduled_at: "08:00:00" }),
      entry("general", { urgency: "general" }),
      entry("urgent", { urgency: "urgent" }),
    ];
    expect(nextUp(list, 12 * 60)).toMatchObject({
      entry: { task: { id: "urgent" } },
      startsIn: null,
    });
    expect(nextUp([], 600)).toBeNull();
  });
});
