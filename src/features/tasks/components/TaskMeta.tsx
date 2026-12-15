import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TaskRow } from "@/types/database";
import { scheduleLabel } from "@/lib/planning";
import { UrgencyChip } from "./UrgencyChip";

/** Urgency chip, the planned day and hour, and the duration, under a task title. */
export function TaskMeta({
  task,
  today,
  showDay = true,
}: {
  task: Pick<TaskRow, "urgency" | "scheduled_on" | "scheduled_at" | "duration_min"> &
    Partial<Pick<TaskRow, "remind">>;
  today: string;
  /** Off where the day is obvious (the today screen shows only the hour). */
  showDay?: boolean;
}) {
  const when = showDay ? scheduleLabel(task, today, formatDate) : null;
  if (!task.urgency && !when && !task.duration_min && !task.remind) return null;
  const r = he.planning.remind;
  return (
    <p className="text-muted mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {task.urgency ? <UrgencyChip urgency={task.urgency} /> : null}
      {when ? <span>{when}</span> : null}
      {task.duration_min ? <span>{he.planning.duration.minutes(task.duration_min)}</span> : null}
      {task.remind && task.scheduled_on ? <span>{r.on(r[task.remind])}</span> : null}
    </p>
  );
}
