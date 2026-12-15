import { describe, expect, it } from "vitest";
import {
  calendarDays,
  dropTime,
  gridHours,
  layoutDay,
  parseCalendarParams,
  shiftCalendar,
} from "@/lib/planning";

const today = "2026-12-15"; // Tuesday

describe("calendar view (13א)", () => {
  it("reads the URL", () => {
    expect(parseCalendarParams({}, today)).toEqual({ view: "day", date: today });
    expect(parseCalendarParams({ view: "week", date: "2026-12-20" }, today)).toEqual({
      view: "week",
      date: "2026-12-20",
    });
    expect(parseCalendarParams({ view: "month", date: "nope" }, today)).toEqual({
      view: "day",
      date: today,
    });
  });

  it("shows the week by the user's first day", () => {
    expect(calendarDays({ view: "week", date: today }, 0)).toEqual([
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ]);
    expect(calendarDays({ view: "week", date: today }, 1)[0]).toBe("2026-12-14");
    expect(calendarDays({ view: "day", date: today }, 0)).toEqual([today]);
    expect(shiftCalendar({ view: "week", date: today }, -1)).toBe("2026-12-08");
    expect(shiftCalendar({ view: "day", date: today }, 1)).toBe("2026-12-16");
  });

  it("widens the hours to fit every task", () => {
    expect(gridHours("09:00", "18:00", [])).toEqual({ start: 480, end: 1140 });
    expect(gridHours("09:00", "18:00", [{ at: "06:30", durationMin: 30 }])).toEqual({
      start: 360,
      end: 1140,
    });
    expect(gridHours("09:00", "23:30", [{ at: "23:00", durationMin: 120 }]).end).toBe(1440);
  });

  it("puts overlapping tasks side by side", () => {
    const placed = layoutDay(
      [
        { id: "a", at: "09:00", durationMin: 60 },
        { id: "b", at: "09:30", durationMin: 30 },
        { id: "c", at: "10:00", durationMin: null },
        { id: "d", at: "12:00", durationMin: 5 },
      ],
      480,
    );
    const by = Object.fromEntries(placed.map((p) => [p.id, p]));
    expect(by.a).toEqual({ id: "a", top: 60, height: 60, lane: 0, lanes: 2 });
    expect(by.b).toMatchObject({ lane: 1, lanes: 2 });
    expect(by.c).toMatchObject({ top: 120, height: 30, lane: 0, lanes: 1 });
    expect(by.d.height).toBe(15);
  });

  it("snaps a drop to the grid inside the day", () => {
    expect(dropTime(70, 480, 1140)).toBe("09:15");
    expect(dropTime(-40, 480, 1140)).toBe("08:00");
    expect(dropTime(5000, 480, 1140)).toBe("18:45");
  });
});
