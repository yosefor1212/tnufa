import { addDays, localDateTimeInstant, shortTime } from "@/lib/dates";
import { DEFAULT_DURATION, MORNING_REMINDER_TIME } from "@/lib/planning";
import type { TaskRow } from "@/types/database";

export type IcsTask = Pick<
  TaskRow,
  "id" | "title" | "due_on" | "scheduled_on" | "scheduled_at" | "duration_min" | "remind"
>;

/** Text value escaping (RFC 5545 §3.3.11). */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Lines are folded at 75 bytes (UTF-8 aware: Hebrew letters are 2 bytes each). */
function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, "utf8");
    if (bytes + size > (out.length ? 74 : 75)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

const utcStamp = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const dateValue = (d: string) => d.replace(/-/g, "");

/** The alarm, by the task's reminder: at the time, 10 or 15 minutes before, or in the morning. */
function alarmTrigger(task: IcsTask, day: string, timed: boolean, timeZone: string): string {
  if (task.remind === "morning") {
    return timed
      ? `TRIGGER;VALUE=DATE-TIME:${utcStamp(localDateTimeInstant(day, MORNING_REMINDER_TIME, timeZone))}`
      : `TRIGGER:PT${Number(MORNING_REMINDER_TIME.slice(0, 2))}H`;
  }
  if (!timed) return `TRIGGER:PT${Number(MORNING_REMINDER_TIME.slice(0, 2))}H`;
  if (task.remind === "at") return "TRIGGER:PT0M";
  if (task.remind === "before10") return "TRIGGER:-PT10M";
  return "TRIGGER:-PT15M";
}

/**
 * One calendar event for a task (with a built-in alert). The planned day and hour if set,
 * otherwise an all-day event on the due date. Null when the task has no day at all.
 */
export function taskIcs(
  task: IcsTask,
  opts: { itemName: string; url: string; timeZone: string; now: Date },
): string | null {
  const day = task.scheduled_on ?? task.due_on;
  if (!day) return null;
  const timed = Boolean(task.scheduled_on && task.scheduled_at);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tnufa//HE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:task-${task.id}@tnufa`,
    `DTSTAMP:${utcStamp(opts.now)}`,
  ];
  if (timed) {
    const start = localDateTimeInstant(day, shortTime(task.scheduled_at as string), opts.timeZone);
    const end = new Date(start.getTime() + (task.duration_min ?? DEFAULT_DURATION) * 60_000);
    lines.push(`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`);
  } else {
    lines.push(
      `DTSTART;VALUE=DATE:${dateValue(day)}`,
      `DTEND;VALUE=DATE:${dateValue(addDays(day, 1))}`,
    );
  }
  lines.push(
    `SUMMARY:${escapeText(task.title)}`,
    `DESCRIPTION:${escapeText(`${opts.itemName}\n${opts.url}`)}`,
    `URL:${opts.url}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(task.title)}`,
    alarmTrigger(task, day, timed, opts.timeZone),
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  );
  return lines.map(fold).join("\r\n") + "\r\n";
}
