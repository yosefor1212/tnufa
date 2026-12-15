"use client";

import { useOptimistic, useState, useTransition } from "react";
import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage, cn } from "@/components/ui";
import type { TaskRow } from "@/types/database";
import { parseChecklist } from "@/lib/planning";
import { setTaskDone } from "../actions";
import type { TaskActionResult } from "../types";
import { DueLine } from "./DueLine";
import { TaskChecklist } from "./TaskChecklist";
import { TaskEditDialog } from "./TaskEditDialog";
import { TaskMeta } from "./TaskMeta";
import { URGENCY_TONE } from "./UrgencyChip";
import { TaskRowButton, UrgencyBar } from "./TaskRowButton";

type Props = {
  task: TaskRow;
  isNext: boolean;
  canEdit: boolean;
  /** "Completed by …" line, already formatted. */
  doneBy?: string;
  timeZone: string;
  today: string;
  weekStart: number;
  /** Shown only in shared items. */
  assigneeName?: string;
  /** Assignable participants (shared items only). */
  members: { userId: string; name: string }[] | null;
};

/** One task row on the item page: complete toggle, and the task itself (a click opens editing). */
export function TaskItem({
  task,
  isNext,
  canEdit,
  doneBy,
  timeZone,
  today,
  weekStart,
  assigneeName,
  members,
}: Props) {
  const [, startTransition] = useTransition();
  const [done, setDoneOptimistic] = useOptimistic(task.status === "done");
  const [editing, setEditing] = useState(false);
  const [result, setResult] = useState<TaskActionResult>();
  const checklist = parseChecklist(task.checklist);

  const toggle = () =>
    startTransition(async () => {
      setDoneOptimistic(!done);
      setResult(await setTaskDone(task.id, !done));
    });

  const body = (
    <>
      <p className={cn("break-words", done && "text-muted line-through")}>
        {task.title}
        {isNext && !done ? (
          <span className="bg-brand-50 text-brand-800 ms-2 inline-block rounded-full px-2 text-sm no-underline">
            {he.tasks.isNext}
          </span>
        ) : null}
      </p>
      {!done ? <TaskMeta task={task} today={today} showChecklist={false} /> : null}
      {task.due_on && !done ? <DueLine dueOn={task.due_on} timeZone={timeZone} /> : null}
      {assigneeName && !done ? (
        <p className="text-muted text-sm">{he.members.assigneeShort(assigneeName)}</p>
      ) : null}
      {done && task.completed_at ? (
        <p className="text-muted text-sm">
          {doneBy
            ? he.tasks.completedBy(doneBy, formatDateTime(task.completed_at, timeZone))
            : he.tasks.completedAt(formatDateTime(task.completed_at, timeZone))}
        </p>
      ) : null}
    </>
  );

  return (
    <li className="border-line relative border-b py-1 last:border-b-0">
      {!done ? <UrgencyBar urgency={task.urgency} /> : null}
      <div className="flex items-start gap-1">
        <CheckButton
          checked={done}
          label={done ? he.tasks.reopen(task.title) : he.tasks.complete(task.title)}
          onClick={toggle}
          disabled={!canEdit}
          tone={task.urgency ? URGENCY_TONE[task.urgency] : null}
        />
        <div className="min-w-0 flex-1">
          {canEdit ? (
            <TaskRowButton label={he.tasks.editLabel(task.title)} onClick={() => setEditing(true)}>
              {body}
            </TaskRowButton>
          ) : (
            <div className="py-2">{body}</div>
          )}
          {checklist?.length && !editing ? (
            <TaskChecklist
              taskId={task.id}
              itemId={task.item_id}
              taskTitle={task.title}
              entries={checklist}
              canEdit={canEdit}
              defaultOpen={false}
            />
          ) : null}
        </div>
      </div>
      {canEdit ? (
        <TaskEditDialog
          task={task}
          today={today}
          weekStart={weekStart}
          members={members}
          canSetNext={!isNext}
          open={editing}
          onClose={() => setEditing(false)}
        />
      ) : null}
      <FormMessage message={result?.error} />
    </li>
  );
}
