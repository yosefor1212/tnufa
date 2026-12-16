import { describe, expect, it } from "vitest";
import { lateMinutes, nextUp } from "@/features/today/next-up";
import { he } from "@/lib/i18n/he";
import type { TodayEntry } from "@/features/today/types";
import type { TaskRow } from "@/types/database";

const T = "2026-12-15";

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
    expect(nextUp(list, 10 * 60, T)).toMatchObject({
      entry: { task: { id: "soon" } },
      startsIn: 30,
    });
  });

  it("a task running now (within its duration) is now", () => {
    const list = [entry("running", { scheduled_at: "09:45:00", duration_min: 30 })];
    expect(nextUp(list, 10 * 60, T)).toMatchObject({ startsIn: 0 });
  });

  it("without a coming hour: a late one first, then the most urgent", () => {
    const list = [
      entry("past", { scheduled_at: "08:00:00" }),
      entry("general", { urgency: "general" }),
      entry("urgent", { urgency: "urgent" }),
    ];
    expect(nextUp(list, 12 * 60, T)).toMatchObject({
      entry: { task: { id: "past" } },
      startsIn: null,
      lateBy: 240,
    });
    expect(nextUp(list.slice(1), 12 * 60, T)).toMatchObject({
      entry: { task: { id: "urgent" } },
      lateBy: null,
    });
    expect(nextUp([], 600, T)).toBeNull();
  });
});

describe("lateMinutes (17ט)", () => {
  const task = (t: Partial<TaskRow>) =>
    ({
      status: "open",
      scheduled_at: null,
      scheduled_on: null,
      duration_min: null,
      ...t,
    }) as TaskRow;

  it("counts from its hour once the hour and its length are over", () => {
    // "לבנות אתר" at 09:00, now 11:35
    expect(lateMinutes(task({ scheduled_at: "09:00:00" }), T, 11 * 60 + 35)).toBe(155);
    expect(lateMinutes(task({ scheduled_at: "09:00:00", scheduled_on: T }), T, 9 * 60 + 1)).toBe(1);
    // still within its length
    expect(lateMinutes(task({ scheduled_at: "09:00:00", duration_min: 60 }), T, 9 * 60 + 30)).toBe(
      null,
    );
  });

  it("not late: no hour, done, still to come, or another day", () => {
    expect(lateMinutes(task({}), T, 600)).toBeNull();
    expect(lateMinutes(task({ scheduled_at: "09:00:00", status: "done" }), T, 700)).toBeNull();
    expect(lateMinutes(task({ scheduled_at: "13:00:00" }), T, 700)).toBeNull();
    expect(
      lateMinutes(task({ scheduled_at: "09:00:00", scheduled_on: "2026-12-14" }), T, 700),
    ).toBeNull();
  });
});

describe("he.today.late", () => {
  it("says how late, in hours and minutes", () => {
    expect(he.today.late(155)).toBe("באיחור של 2:35 שעות");
    expect(he.today.late(60)).toBe("באיחור של שעה");
    expect(he.today.late(180)).toBe("באיחור של 3 שעות");
    expect(he.today.late(35)).toBe("באיחור של 35 דק'");
    expect(he.today.late(65)).toBe("באיחור של 1:05 שעות");
  });
});
