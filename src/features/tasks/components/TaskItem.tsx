"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import {
  Button,
  CheckButton,
  FieldError,
  FormErrors,
  FormMessage,
  TextField,
  buttonClasses,
  cn,
} from "@/components/ui";
import type { TaskRow } from "@/types/database";
import { deleteTask, setNextTask, setTaskAssignee, setTaskDone, updateTask } from "../actions";
import type { TaskActionResult } from "../types";
import { DueLine } from "./DueLine";
import { TaskMeta } from "./TaskMeta";
import { parseChecklist, parseRecurrence } from "@/lib/planning";
import { TaskChecklist } from "./TaskChecklist";
import { KindField } from "./KindField";
import { RecurrenceFields } from "./RecurrenceFields";
import { TaskPlanFields } from "./TaskPlanFields";
import { URGENCY_TONE } from "./UrgencyChip";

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

/** One task row on the item page: complete toggle, title, and an inline edit panel. */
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
  const [pending, startTransition] = useTransition();
  const [done, setDoneOptimistic] = useOptimistic(task.status === "done");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [due, setDue] = useState(task.due_on ?? "");
  const [result, setResult] = useState<TaskActionResult>();
  const formRef = useRef<HTMLFormElement>(null);
  const checklist = parseChecklist(task.checklist);
  // After a validation error, focus the first field to fix (what was typed stays).
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [result]);

  const run = (fn: () => Promise<TaskActionResult>, after?: () => void) =>
    startTransition(async () => {
      const r = await fn();
      setResult(r);
      if (!r?.error) after?.();
    });

  const toggle = () =>
    startTransition(async () => {
      setDoneOptimistic(!done);
      setResult(await setTaskDone(task.id, !done));
    });

  return (
    <li className="border-line border-b py-1 last:border-b-0">
      <div className="flex items-center gap-1">
        <CheckButton
          checked={done}
          label={done ? he.tasks.reopen(task.title) : he.tasks.complete(task.title)}
          onClick={toggle}
          disabled={!canEdit}
          tone={task.urgency ? URGENCY_TONE[task.urgency] : null}
        />
        <div className="min-w-0 flex-1 py-2">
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
          {checklist && (checklist.length || (editing && canEdit)) ? (
            <TaskChecklist
              taskId={task.id}
              itemId={task.item_id}
              taskTitle={task.title}
              entries={checklist}
              canEdit={canEdit}
              defaultOpen={editing}
            />
          ) : null}
        </div>
        {canEdit && !editing ? (
          <Button
            variant="ghost"
            className="text-muted px-3 text-sm"
            aria-label={he.tasks.editLabel(task.title)}
            onClick={() => setEditing(true)}
          >
            {he.tasks.edit}
          </Button>
        ) : null}
      </div>

      {editing ? (
        <form
          className="bg-surface mb-2 space-y-3 rounded-xl p-3"
          aria-busy={pending}
          ref={formRef}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            run(
              () => updateTask(task.id, fd),
              () => setEditing(false),
            );
          }}
        >
          <FormErrors result={result} />
          <TextField
            id={`task-title-${task.id}`}
            name="title"
            label={he.tasks.titleLabel}
            defaultValue={task.title}
            maxLength={200}
            required
            autoFocus
            error={result?.fieldErrors?.[`task-title-${task.id}`]}
          />
          <div className="space-y-1">
            <label htmlFor={`due-${task.id}`} className="block text-sm font-medium">
              {he.tasks.dueLabel}
            </label>
            <span className="flex gap-2">
              <input
                id={`due-${task.id}`}
                name="due_on"
                aria-invalid={result?.fieldErrors?.[`due-${task.id}`] ? true : undefined}
                type="date"
                value={due}
                onChange={(e) => setDue(e.currentTarget.value)}
                className="border-line block min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-base"
              />
              {due ? (
                <Button variant="secondary" onClick={() => setDue("")}>
                  {he.tasks.dueClear}
                </Button>
              ) : null}
            </span>
            <FieldError id={`due-${task.id}`} error={result?.fieldErrors?.[`due-${task.id}`]} />
          </div>
          <KindField initial={task.kind} />
          <TaskPlanFields initial={task} today={today} weekStart={weekStart} />
          <RecurrenceFields
            suffix={task.id}
            initial={parseRecurrence(task.recurrence)}
            errors={result?.fieldErrors}
          />
          {members ? (
            <label className="block space-y-1">
              <span className="text-sm font-medium">{he.members.assignee}</span>
              <select
                defaultValue={task.assignee_id ?? ""}
                disabled={pending}
                onChange={(e) => {
                  const value = e.currentTarget.value || null;
                  run(() => setTaskAssignee(task.id, value));
                }}
                className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
              >
                <option value="">{he.members.noAssignee}</option>
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>
              {he.common.save}
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setEditing(false);
                setConfirmDelete(false);
                setDue(task.due_on ?? "");
                setResult(undefined);
              }}
            >
              {he.common.cancel}
            </Button>
            {task.scheduled_on || task.due_on ? (
              <a
                href={`/export/task/${task.id}`}
                download
                aria-label={he.planning.calendar.addLabel(task.title)}
                className={buttonClasses("secondary")}
              >
                {he.planning.calendar.add}
              </a>
            ) : null}
            {!done && !isNext ? (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  run(
                    () => setNextTask(task.item_id, task.id),
                    () => setEditing(false),
                  )
                }
              >
                {he.tasks.setNext}
              </Button>
            ) : null}
            {confirmDelete ? (
              <span className="flex flex-wrap items-center gap-2">
                <span>{he.tasks.deleteConfirm}</span>
                <Button
                  variant="danger"
                  disabled={pending}
                  onClick={() => run(() => deleteTask(task.id))}
                >
                  {he.tasks.deleteYes}
                </Button>
              </span>
            ) : (
              <Button
                variant="ghost"
                className="text-red-700"
                aria-label={he.tasks.deleteLabel(task.title)}
                onClick={() => setConfirmDelete(true)}
              >
                {he.tasks.delete}
              </Button>
            )}
          </div>
        </form>
      ) : null}
      {!editing ? <FormMessage message={result?.error} /> : null}
    </li>
  );
}
