import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TaskRow } from "@/types/database";
import { parseRecurrence, recurrenceLabel, scheduleLabel } from "@/lib/planning";
import { UrgencyChip } from "./UrgencyChip";

/** Urgency chip, the planned day and hour, and the duration, under a task title. */
export function TaskMeta({
  task,
  today,
  showDay = true,
}: {
  task: Pick<TaskRow, "urgency" | "scheduled_on" | "scheduled_at" | "duration_min"> &
    Partial<Pick<TaskRow, "remind" | "recurrence" | "kind">>;
  today: string;
  /** Off where the day is obvious (the today screen shows only the hour). */
  showDay?: boolean;
}) {
  const when = showDay ? scheduleLabel(task, today, formatDate) : null;
  const rule = parseRecurrence(task.recurrence);
  const kind = task.kind && task.kind !== "task" ? task.kind : null;
  if (!task.urgency && !when && !task.duration_min && !task.remind && !rule && !kind) return null;
  const r = he.planning.remind;
  const k = he.planning.kind;
  return (
    <p className="text-muted mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {kind ? (
        <span className="text-ink font-medium">
          <span aria-hidden="true">{k.symbol[kind]} </span>
          {k[kind]}
        </span>
      ) : null}
      {task.urgency ? <UrgencyChip urgency={task.urgency} /> : null}
      {when ? <span>{when}</span> : null}
      {task.duration_min ? <span>{he.planning.duration.minutes(task.duration_min)}</span> : null}
      {task.remind && task.scheduled_on ? <span>{r.on(r[task.remind])}</span> : null}
      {rule ? (
        <span>
          <span aria-hidden="true">↻ </span>
          {he.planning.recurrence.badge}: {recurrenceLabel(rule)}
        </span>
      ) : null}
    </p>
  );
}
