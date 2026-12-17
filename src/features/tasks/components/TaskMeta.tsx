import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { TaskRow } from "@/types/database";
import {
  checklistProgress,
  parseChecklist,
  parseRecurrence,
  recurrenceLabel,
  scheduleLabel,
} from "@/lib/planning";
import { BellIcon, ClockIcon, RepeatIcon } from "@/components/ui/icons";
import { UrgencyChip } from "./UrgencyChip";

function IconNote({ Icon, text }: { Icon: typeof BellIcon; text: string }) {
  return (
    <span className="text-ink inline-flex items-center" title={text}>
      <Icon className="size-4" />
      <span className="sr-only">{text}</span>
    </span>
  );
}

/** Urgency chip, the planned day and hour, and the duration, under a task title. */
export function TaskMeta({
  task,
  today,
  showDay = true,
  showChecklist = true,
}: {
  task: Pick<TaskRow, "urgency" | "scheduled_on" | "scheduled_at" | "duration_min"> &
    Partial<
      Pick<
        TaskRow,
        "remind" | "recurrence" | "kind" | "checklist" | "work_state" | "waiting_reason"
      >
    >;
  today: string;
  /** Off where the day is obvious (the today screen shows only the hour). */
  showDay?: boolean;
  /** Off on the item page, where the checklist itself shows the counter. */
  showChecklist?: boolean;
}) {
  const when = showDay ? scheduleLabel(task, today, formatDate) : null;
  const rule = parseRecurrence(task.recurrence);
  const kind = task.kind && task.kind !== "task" ? task.kind : null;
  const list = showChecklist ? parseChecklist(task.checklist) : null;
  const progress = list?.length ? checklistProgress(list) : null;
  const waiting = task.work_state === "waiting" ? (task.waiting_reason ?? "answer") : null;
  const doing = task.work_state === "doing";
  if (
    !task.urgency &&
    !waiting &&
    !doing &&
    !when &&
    !task.duration_min &&
    !task.remind &&
    !rule &&
    !kind &&
    !progress
  ) {
    return null;
  }
  const c = he.planning.checklist;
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
      {doing ? <span className="text-ink font-medium">{he.stage2.states.doingBadge}</span> : null}
      {waiting ? (
        <span className="text-ink font-medium">
          <span aria-hidden="true">⏳ </span>
          {he.stage2.states.waitingBadge(he.stage2.states.reasons[waiting])}
        </span>
      ) : null}
      {when ? (
        <span className="inline-flex items-center gap-1">
          <ClockIcon className="size-4 shrink-0" />
          {when}
        </span>
      ) : null}
      {task.duration_min ? <span>{he.planning.duration.minutes(task.duration_min)}</span> : null}
      {/* 17ג: reminder and repeat as small icons; the words stay for screen readers and on hover */}
      {task.remind && task.scheduled_on ? (
        <IconNote Icon={BellIcon} text={r.on(r[task.remind])} />
      ) : null}
      {rule ? (
        <IconNote
          Icon={RepeatIcon}
          text={`${he.planning.recurrence.badge}: ${recurrenceLabel(rule)}`}
        />
      ) : null}
      {rule?.paused ? <span>{he.planning.recurrence.pausedBadge}</span> : null}
      {rule?.until ? (
        <span>{he.planning.recurrence.endsBadge(rule.until.split("-").reverse().join("."))}</span>
      ) : null}
      {progress ? (
        <span>
          <span aria-hidden="true">
            ☑ <bdi dir="ltr">{c.count(progress.done, progress.total)}</bdi>
          </span>
          <span className="sr-only">{c.countLabel(progress.done, progress.total)}</span>
        </span>
      ) : null}
    </p>
  );
}
