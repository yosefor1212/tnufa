"use client";

import { useOptimistic, useState, useTransition } from "react";
import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage, cn } from "@/components/ui";
import type { ProjectInfo } from "@/features/projects";
import type { TaskRow } from "@/types/database";
import { parseChecklist, type SeriesStats } from "@/lib/planning";
import { setNextTask, setTaskDone } from "../actions";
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
  /** 18: choosable projects (only when the item has more than "כללי"). */
  projects?: ProjectInfo[] | null;
  /** Stage 1 part 2: how the series is going (recurring tasks). */
  stats?: SeriesStats | null;
  /** Stage 2: titles of open tasks this one waits for, its dependency ids, and choosable tasks. */
  blockedBy?: string[];
  dependsOn?: string[];
  siblings?: { id: string; title: string }[] | null;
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
  projects = null,
  stats = null,
  blockedBy = [],
  dependsOn,
  siblings = null,
}: Props) {
  const [, startTransition] = useTransition();
  const [starring, startStar] = useTransition();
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
      <p className={cn("break-words", done && "text-muted line-through")}>{task.title}</p>
      {!done ? <TaskMeta task={task} today={today} showChecklist={false} /> : null}
      {!done && task.status !== "cancelled" && (blockedBy.length || dependsOn?.length) ? (
        <p className="text-muted text-sm">
          {blockedBy.length ? (
            <>
              <span aria-hidden="true">🔗 </span>
              {he.stage2.deps.waitingFor(blockedBy.join("، "))}
            </>
          ) : (
            he.stage2.deps.canNow
          )}
        </p>
      ) : null}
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
        {canEdit && !done ? (
          <button
            type="button"
            aria-pressed={isNext}
            aria-label={he.tasks.starLabel(task.title, isNext)}
            disabled={starring}
            onClick={() =>
              startStar(async () =>
                setResult(await setNextTask(task.item_id, isNext ? null : task.id)),
              )
            }
            className={cn(
              "focus-visible:outline-brand-700 flex min-h-11 min-w-11 shrink-0 flex-col items-center justify-center rounded-lg px-1 text-xs focus-visible:outline-2",
              isNext ? "text-muted" : "text-muted hover:text-ink",
            )}
          >
            <span aria-hidden="true" className="text-xl leading-none">
              {isNext ? "★" : "☆"}
            </span>
            {he.tasks.starShort}
          </button>
        ) : null}
      </div>
      {canEdit ? (
        <TaskEditDialog
          task={task}
          today={today}
          weekStart={weekStart}
          members={members}
          projects={projects}
          canSetNext={!isNext}
          stats={stats}
          siblings={siblings}
          dependsOn={dependsOn}
          open={editing}
          onClose={() => setEditing(false)}
        />
      ) : null}
      <FormMessage message={result?.error} />
    </li>
  );
}
