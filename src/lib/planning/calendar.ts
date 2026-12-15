/**
 * The day/week calendar (13א): which days to show, the hours of the grid, and where each
 * task sits (top, height, side-by-side lanes when tasks overlap). Pure, tested in calendar.test.
 */
import {
  addDays,
  isLocalDate,
  minutesToTime,
  periodRange,
  timeToMinutes,
  type LocalDate,
} from "@/lib/dates";
import { DEFAULT_DURATION } from "./index";

export type CalendarView = "day" | "week";

/** Grid rows are this many minutes; a drop lands on the nearest one. */
export const SLOT_MINUTES = 15;

export type CalendarParams = { view: CalendarView; date: LocalDate };

type Params = Record<string, string | string[] | undefined>;

/** ?view=week&date=2026-12-15; anything unknown → today's day view (week on a computer is a link away). */
export function parseCalendarParams(params: Params, today: LocalDate): CalendarParams {
  const view = params.view === "week" ? "week" : "day";
  const raw = typeof params.date === "string" ? params.date : "";
  return { view, date: isLocalDate(raw) ? raw : today };
}

export function calendarDays(p: CalendarParams, weekStart: number): LocalDate[] {
  if (p.view === "day") return [p.date];
  const { start } = periodRange("week", p.date, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** The date one step back or forward (a day, or a week). */
export function shiftCalendar(p: CalendarParams, by: -1 | 1): LocalDate {
  return addDays(p.date, by * (p.view === "week" ? 7 : 1));
}

/**
 * Hours of the grid: the working hours, an hour of margin, widened to fit every task that day.
 * Whole hours, inside 00:00–24:00.
 */
export function gridHours(
  workStart: string,
  workEnd: string,
  tasks: readonly { at: string; durationMin: number | null }[],
): { start: number; end: number } {
  let start = timeToMinutes(workStart) - 60;
  let end = timeToMinutes(workEnd) + 60;
  for (const t of tasks) {
    const s = timeToMinutes(t.at);
    start = Math.min(start, s);
    end = Math.max(end, s + (t.durationMin ?? DEFAULT_DURATION));
  }
  return {
    start: Math.max(0, Math.floor(start / 60) * 60),
    end: Math.min(24 * 60, Math.ceil(end / 60) * 60),
  };
}

export type CalendarTask = { id: string; at: string; durationMin: number | null };
export type PlacedTask = {
  id: string;
  /** minutes from the top of the grid */
  top: number;
  height: number;
  lane: number;
  lanes: number;
};

/** Places one day's timed tasks; overlapping ones share the width in lanes. */
export function layoutDay(tasks: readonly CalendarTask[], gridStart: number): PlacedTask[] {
  const items = tasks
    .map((t) => {
      const start = timeToMinutes(t.at);
      return { id: t.id, start, end: start + Math.max(t.durationMin ?? DEFAULT_DURATION, 15) };
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out: PlacedTask[] = [];
  // Groups of tasks that overlap each other (directly or through a chain).
  let group: ((typeof items)[number] & { lane: number })[] = [];
  let groupEnd = -1;
  const flush = () => {
    const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
    for (const g of group) {
      out.push({
        id: g.id,
        top: g.start - gridStart,
        height: g.end - g.start,
        lane: g.lane,
        lanes,
      });
    }
    group = [];
  };
  for (const it of items) {
    if (it.start >= groupEnd) {
      flush();
      groupEnd = -1;
    }
    const busy = new Set(group.filter((g) => g.end > it.start).map((g) => g.lane));
    let lane = 0;
    while (busy.has(lane)) lane += 1;
    group.push({ ...it, lane });
    groupEnd = Math.max(groupEnd, it.end);
  }
  flush();
  return out;
}

/** A drop at `offset` minutes from the top of the grid → "HH:MM", on the slot grid, inside the day. */
export function dropTime(offset: number, gridStart: number, gridEnd: number): string {
  const snapped = Math.round(offset / SLOT_MINUTES) * SLOT_MINUTES + gridStart;
  return minutesToTime(Math.min(Math.max(snapped, gridStart), gridEnd - SLOT_MINUTES));
}
