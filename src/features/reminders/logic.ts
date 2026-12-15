import { shortTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { reminderFireAt } from "@/lib/planning";
import type { PushPayload } from "@/lib/push";
import type { TaskRow } from "@/types/database";

/** A reminder this late (job down, phone off) is dropped rather than sent hours after. */
export const REMINDER_GRACE_MS = 3 * 60 * 60 * 1000;

export type ReminderTask = Pick<
  TaskRow,
  "id" | "title" | "item_id" | "remind" | "remind_user_id" | "scheduled_on" | "scheduled_at"
>;

/**
 * Which pending reminders to send now and which are too old to send (marked as handled).
 * `timeZoneOf` gives the time zone of the person who asked for the reminder.
 */
export function dueReminders(
  tasks: ReminderTask[],
  timeZoneOf: (userId: string) => string | undefined,
  now: Date,
): { send: ReminderTask[]; expired: ReminderTask[] } {
  const send: ReminderTask[] = [];
  const expired: ReminderTask[] = [];
  for (const t of tasks) {
    const tz = t.remind_user_id ? timeZoneOf(t.remind_user_id) : undefined;
    if (!tz) continue;
    const at = reminderFireAt(t, tz);
    if (!at || at > now) continue;
    (now.getTime() - at.getTime() > REMINDER_GRACE_MS ? expired : send).push(t);
  }
  return { send, expired };
}

/** The notification text: "תזכורת: <task>" and when, with the item name. */
export function reminderMessage(task: ReminderTask, itemName: string): PushPayload {
  const r = he.planning.remind;
  const time = task.scheduled_at ? shortTime(task.scheduled_at) : null;
  const body =
    task.remind === "morning"
      ? time
        ? r.pushMorningAt(time, itemName)
        : r.pushMorning(itemName)
      : task.remind === "at" || !time
        ? r.pushNow(itemName)
        : r.pushBefore(task.remind === "before10" ? 10 : 15, time, itemName);
  return { title: r.pushTitle(task.title), body, url: "/today", tag: `task-${task.id}` };
}
