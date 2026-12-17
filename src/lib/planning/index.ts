import {
  addDays,
  isLocalDate,
  isTimeOfDay,
  localDateTimeInstant,
  planningWeekStart,
  shortTime,
  type LocalDate,
} from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TaskRemind, TaskRow, TaskUrgency } from "@/types/database";

export const URGENCIES: readonly TaskUrgency[] = ["urgent", "medium", "general"];
/** Offered as quick choices; "more" opens LONG_DURATIONS. */
export const QUICK_DURATIONS = [15, 30] as const;
export const LONG_DURATIONS = [60, 90, 120, 180] as const;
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
> & {
  /** Only when the form has the reminder field (forms without it leave the reminder alone). */
  remind?: TaskRemind | null;
};

/** Offered in the task form. "before10" is used by "plan my day". */
export const REMINDERS: readonly TaskRemind[] = ["at", "before15", "morning"];
const ALL_REMINDERS: readonly TaskRemind[] = ["at", "before10", "before15", "morning"];
/** "In the morning" of the planned day, in the user's time zone. */
export const MORNING_REMINDER_TIME = "08:00";

/** When a reminder should go out, or null if the plan doesn't allow one. */
export function reminderFireAt(
  task: Pick<TaskRow, "remind" | "scheduled_on" | "scheduled_at">,
  timeZone: string,
): Date | null {
  if (!task.remind || !task.scheduled_on) return null;
  if (task.remind === "morning") {
    return localDateTimeInstant(task.scheduled_on, MORNING_REMINDER_TIME, timeZone);
  }
  if (!task.scheduled_at) return null;
  const at = localDateTimeInstant(task.scheduled_on, shortTime(task.scheduled_at), timeZone);
  const before = task.remind === "before10" ? 10 : task.remind === "before15" ? 15 : 0;
  return new Date(at.getTime() - before * 60_000);
}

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
  const fields: PlanFields = {
    urgency: (urgency || null) as TaskUrgency | null,
    scheduled_on: day || null,
    scheduled_at: time ? shortTime(time) : null,
    duration_min: minutes,
  };
  if (fd.has("remind")) {
    const remind = get("remind");
    if (remind && !ALL_REMINDERS.includes(remind as TaskRemind)) return { error: e.invalidRemind };
    if (remind && !day) return { error: e.remindNeedsDay };
    if (remind && remind !== "morning" && !time) return { error: e.remindNeedsTime };
    fields.remind = (remind || null) as TaskRemind | null;
  }
  return { fields };
}

/** The same fields without the reminder (for a database that doesn't have it yet). */
export function withoutRemind(fields: PlanFields): PlanFields {
  const rest = { ...fields };
  delete rest.remind;
  return rest;
}

/** Whether the form carries planning fields at all (older forms don't). */
export function hasPlanFields(fd: FormData): boolean {
  return fd.has("urgency") || fd.has("scheduled_on") || fd.has("duration_min");
}

export * from "./day";
export * from "./recurrence";
export * from "./recurrence-form";
export * from "./series";
export * from "./kind";
export * from "./parse-text";
export * from "./checklist";
export * from "./calendar";
export * from "./habits";
export * from "./states";
export * from "./milestones";
