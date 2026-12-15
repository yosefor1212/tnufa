import {
  addDays,
  isLocalDate,
  isTimeOfDay,
  planningWeekStart,
  shortTime,
  type LocalDate,
} from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TaskRow, TaskUrgency } from "@/types/database";

export const URGENCIES: readonly TaskUrgency[] = ["urgent", "medium", "general"];
/** Offered as quick choices; "more" opens LONG_DURATIONS. */
export const QUICK_DURATIONS = [15, 30, 60] as const;
export const LONG_DURATIONS = [90, 120, 180] as const;
/** What "plan my day" assumes when a task has no duration. */
export const DEFAULT_DURATION = 30;

/** Sort weight: urgent first, tasks without urgency before "general". */
export function urgencyRank(u: TaskUrgency | null): number {
  return u === "urgent" ? 0 : u === "medium" ? 1 : u === null ? 2 : 3;
}

type Sortable = Pick<TaskRow, "urgency" | "scheduled_on" | "scheduled_at" | "created_at">;

/** Default task order: urgency, then the day and hour planned, then oldest first. */
export function compareTasks(a: Sortable, b: Sortable): number {
  return (
    urgencyRank(a.urgency) - urgencyRank(b.urgency) ||
    (a.scheduled_on ?? "9999").localeCompare(b.scheduled_on ?? "9999") ||
    (a.scheduled_at ?? "99").localeCompare(b.scheduled_at ?? "99") ||
    a.created_at.localeCompare(b.created_at)
  );
}

export type QuickDay = "today" | "tomorrow" | "week";

/** "This week" = the last day of the current week (by the user's first day of the week). */
export function quickDayDate(kind: QuickDay, today: LocalDate, weekStart: number): LocalDate {
  if (kind === "today") return today;
  if (kind === "tomorrow") return addDays(today, 1);
  const nextWeek = planningWeekStart(addDays(today, 1), weekStart);
  return addDays(nextWeek, -1);
}

/** Which quick choice a stored date matches (for showing the form again). */
export function quickDayOf(
  date: LocalDate | null,
  today: LocalDate,
  weekStart: number,
): QuickDay | "date" | null {
  if (!date) return null;
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  if (date === quickDayDate("week", today, weekStart)) return "week";
  return "date";
}

/** "לביצוע היום · בשעה 09:30" style label, or null when nothing is planned. */
export function scheduleLabel(
  task: Pick<TaskRow, "scheduled_on" | "scheduled_at">,
  today: LocalDate,
  formatDay: (d: LocalDate) => string,
): string | null {
  if (!task.scheduled_on) return null;
  const p = he.planning;
  const day =
    task.scheduled_on === today
      ? p.scheduledToday
      : task.scheduled_on === addDays(today, 1)
        ? p.scheduledTomorrow
        : p.scheduled(formatDay(task.scheduled_on));
  return task.scheduled_at ? `${day} · ${p.at(shortTime(task.scheduled_at))}` : day;
}

export type PlanFields = Pick<
  TaskRow,
  "urgency" | "scheduled_on" | "scheduled_at" | "duration_min"
>;

/** Reads the optional planning fields of a task form. Empty = not set. */
export function parsePlanFields(fd: FormData): { fields: PlanFields } | { error: string } {
  const e = he.planning.errors;
  const get = (name: string) => String(fd.get(name) ?? "").trim();
  const urgency = get("urgency");
  const day = get("scheduled_on");
  const time = get("scheduled_at");
  const duration = get("duration_min");

  if (urgency && !URGENCIES.includes(urgency as TaskUrgency)) return { error: e.invalidUrgency };
  if (day && !isLocalDate(day)) return { error: he.tasks.errors.invalidDate };
  if (time && !isTimeOfDay(time)) return { error: e.invalidTime };
  if (time && !day) return { error: e.timeNeedsDay };
  const minutes = duration ? Number(duration) : null;
  if (minutes !== null && (!Number.isInteger(minutes) || minutes < 5 || minutes > 600)) {
    return { error: e.invalidDuration };
  }
  return {
    fields: {
      urgency: (urgency || null) as TaskUrgency | null,
      scheduled_on: day || null,
      scheduled_at: time ? shortTime(time) : null,
      duration_min: minutes,
    },
  };
}

/** Whether the form carries planning fields at all (older forms don't). */
export function hasPlanFields(fd: FormData): boolean {
  return fd.has("urgency") || fd.has("scheduled_on") || fd.has("duration_min");
}
