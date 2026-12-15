import { addDays, localDateTimeInstant, partsInZone, shortTime, toLocalDate } from "@/lib/dates";
import { DEFAULT_DURATION } from "@/lib/planning";
import type { TaskRow } from "@/types/database";

/**
 * Mapping between a Tnufa task and a Google Calendar event (11d). Pure, so the two-way rules
 * are tested before any connection exists. Only the day, hour, length and title travel;
 * everything else stays in Tnufa.
 */
export type GoogleEvent = {
  id?: string;
  status?: "confirmed" | "tentative" | "cancelled";
  summary?: string;
  description?: string;
  start?: { date?: string; dateTime?: string; timeZone?: string };
  end?: { date?: string; dateTime?: string; timeZone?: string };
  extendedProperties?: { private?: Record<string, string> };
  updated?: string;
};

export type SyncTask = Pick<
  TaskRow,
  "id" | "title" | "scheduled_on" | "scheduled_at" | "duration_min" | "due_on"
>;

/** The event for a task, or null when it has no day (then the event should be removed). */
export function taskToGoogleEvent(
  task: SyncTask,
  timeZone: string,
  url: string,
): GoogleEvent | null {
  const day = task.scheduled_on ?? task.due_on;
  if (!day) return null;
  const base: GoogleEvent = {
    summary: task.title,
    description: url,
    extendedProperties: { private: { tnufaTaskId: task.id } },
  };
  if (task.scheduled_on && task.scheduled_at) {
    const start = localDateTimeInstant(day, shortTime(task.scheduled_at), timeZone);
    const end = new Date(start.getTime() + (task.duration_min ?? DEFAULT_DURATION) * 60_000);
    return {
      ...base,
      start: { dateTime: start.toISOString(), timeZone },
      end: { dateTime: end.toISOString(), timeZone },
    };
  }
  return { ...base, start: { date: day }, end: { date: addDays(day, 1) } };
}

export type TaskPatch = Partial<
  Pick<TaskRow, "title" | "scheduled_on" | "scheduled_at" | "duration_min">
>;

/**
 * A change made in Google, as a change to the task. A cancelled event only clears the plan
 * (the task itself is never deleted from the calendar side).
 */
export function googleEventToTaskPatch(event: GoogleEvent, timeZone: string): TaskPatch {
  if (event.status === "cancelled") return { scheduled_on: null, scheduled_at: null };
  const patch: TaskPatch = {};
  if (event.summary?.trim()) patch.title = event.summary.trim().slice(0, 200);
  if (event.start?.date) {
    patch.scheduled_on = event.start.date;
    patch.scheduled_at = null;
  } else if (event.start?.dateTime) {
    const start = new Date(event.start.dateTime);
    const p = partsInZone(start, timeZone);
    patch.scheduled_on = toLocalDate(start, timeZone);
    patch.scheduled_at = `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
    if (event.end?.dateTime) {
      const minutes = Math.round(
        (new Date(event.end.dateTime).getTime() - start.getTime()) / 60_000,
      );
      if (minutes >= 5 && minutes <= 600) patch.duration_min = minutes;
    }
  }
  return patch;
}
