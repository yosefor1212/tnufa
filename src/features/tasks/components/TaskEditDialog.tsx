"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { parseChecklist, parseRecurrence, type SeriesStats } from "@/lib/planning";
import {
  Button,
  Dialog,
  FieldError,
  FormErrors,
  TextField,
  buttonClasses,
  showToast,
} from "@/components/ui";
import { ProjectSelect, type ProjectInfo } from "@/features/projects";
import type { TaskRow } from "@/types/database";
import { deleteTask, setNextTask, setTaskAssignee, updateTask } from "../actions";
import type { TaskActionResult } from "../types";
import { KindField } from "./KindField";
import { MoveToItem } from "./MoveToItem";
import { RecurrenceFields } from "./RecurrenceFields";
import { TaskChecklist } from "./TaskChecklist";
import { TaskPlanFields } from "./TaskPlanFields";
import { TaskStatePanel, type DependencyChoice } from "./TaskStatePanel";

export type TaskEditProps = {
  task: TaskRow;
  today: string;
  weekStart: number;
  /** Assignable participants (shared items only). */
  members?: { userId: string; name: string }[] | null;
  /** 18: choosable projects (only when the item has more than "כללי"). */
  projects?: ProjectInfo[] | null;
  /** Offer "set as next step" (item page, when it isn't already). */
  canSetNext?: boolean;
  /** Stage 1 part 2: how this series is going (recurring tasks on the item page). */
  stats?: SeriesStats | null;
  /** Stage 2: other open tasks of the item this one may depend on, and its current dependencies. */
  siblings?: DependencyChoice[] | null;
  dependsOn?: string[];
};

/**
 * Editing one task in a dialog (bottom sheet on mobile): title, due date, planning, repeat,
 * checklist, and the less common actions (calendar file, next step, delete). Opened by a click on
 * the task row, on the item page and on Today (17ב).
 */
export function TaskEditDialog({
  task,
  today,
  weekStart,
  members = null,
  projects = null,
  canSetNext = false,
  stats = null,
  siblings = null,
  dependsOn,
  open,
  onClose,
}: TaskEditProps & { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title={he.tasks.editTitle} closeLabel={he.common.close}>
      {open ? (
        <TaskEditForm
          task={task}
          today={today}
          weekStart={weekStart}
          members={members}
          projects={projects}
          canSetNext={canSetNext}
          stats={stats}
          siblings={siblings}
          dependsOn={dependsOn}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function TaskEditForm({
  task,
  today,
  weekStart,
  members,
  projects = null,
  canSetNext,
  stats = null,
  siblings = null,
  dependsOn,
  onClose,
}: TaskEditProps & { onClose: () => void }) {
  const [pending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [moving, setMoving] = useState(false);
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
      if (!r?.error && !r?.fieldErrors) after?.();
    });

  return (
    <div className="space-y-3">
      <form
        id={`task-edit-${task.id}`}
        className="space-y-3"
        aria-busy={pending}
        ref={formRef}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          run(() => updateTask(task.id, fd), onClose);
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
        {projects && projects.length > 1 ? (
          <ProjectSelect id={`project-${task.id}`} projects={projects} value={task.project_id} />
        ) : null}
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
          stats={stats}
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
      </form>

      <TaskStatePanel task={task} siblings={siblings} dependsOn={dependsOn} onChanged={onClose} />

      {checklist ? (
        <TaskChecklist
          taskId={task.id}
          itemId={task.item_id}
          taskTitle={task.title}
          entries={checklist}
          canEdit
          defaultOpen
        />
      ) : null}

      <div className="border-line flex flex-wrap gap-2 border-t pt-3">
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
        {canSetNext && task.status !== "done" ? (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => run(() => setNextTask(task.item_id, task.id), onClose)}
          >
            {he.tasks.setNext}
          </Button>
        ) : null}
        {task.status !== "done" ? (
          <Button variant="secondary" aria-expanded={moving} onClick={() => setMoving((m) => !m)}>
            {he.tasks.move.title}
          </Button>
        ) : null}
        {moving ? (
          <div className="basis-full">
            <MoveToItem
              taskId={task.id}
              currentItemId={task.item_id}
              onMoved={() => {
                showToast(he.tasks.move.moved);
                onClose();
              }}
            />
          </div>
        ) : null}
        {confirmDelete ? (
          <span className="flex flex-wrap items-center gap-2">
            <span>{he.tasks.deleteConfirm}</span>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() => run(() => deleteTask(task.id), onClose)}
            >
              {he.tasks.deleteYes}
            </Button>
          </span>
        ) : (
          <Button
            variant="ghost"
            className="text-late"
            aria-label={he.tasks.deleteLabel(task.title)}
            onClick={() => setConfirmDelete(true)}
          >
            {he.tasks.delete}
          </Button>
        )}
      </div>
      {/* 18: always visible at the bottom of the sheet, whatever is scrolled */}
      <div className="border-line sticky -bottom-3 z-10 -mx-4 -mb-3 flex flex-wrap gap-2 border-t bg-white px-4 py-3">
        <Button type="submit" form={`task-edit-${task.id}`} disabled={pending}>
          {he.common.save}
        </Button>
        <Button variant="secondary" onClick={onClose}>
          {he.common.cancel}
        </Button>
      </div>
    </div>
  );
}
