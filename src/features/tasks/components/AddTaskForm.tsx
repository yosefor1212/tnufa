"use client";

import { useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import {
  FieldError,
  FormErrors,
  SubmitButton,
  describedBy,
  fieldClasses,
  useFormAction,
} from "@/components/ui";
import { ProjectSelect, type ProjectInfo } from "@/features/projects";
import { addTask } from "../actions";
import { KindField } from "./KindField";
import { RecurrenceFields } from "./RecurrenceFields";
import { TaskPlanFields } from "./TaskPlanFields";

export function AddTaskForm({
  itemId,
  today,
  weekStart,
  projects = null,
}: {
  itemId: string;
  today: string;
  weekStart: number;
  projects?: ProjectInfo[] | null;
}) {
  const { state, pending, onSubmit, ref } = useFormAction(addTask.bind(null, itemId));
  const inputRef = useRef<HTMLInputElement>(null);
  const errors = state?.fieldErrors ?? {};
  // Remounts the planning fields after a save, so they start empty again.
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.success) setRound(round + 1);
  }

  // After a successful add (only then): clear the form and keep focus for the next task.
  useEffect(() => {
    if (state?.success) {
      ref.current?.reset();
      inputRef.current?.focus();
    }
  }, [state, ref]);

  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-2">
      <FormErrors result={state} />
      <div className="flex gap-2">
        <label htmlFor="new-task" className="sr-only">
          {he.tasks.addLabel}
        </label>
        <input
          ref={inputRef}
          id="new-task"
          name="title"
          placeholder={he.tasks.addPlaceholder}
          maxLength={200}
          required
          aria-invalid={errors["new-task"] ? true : undefined}
          aria-describedby={describedBy("new-task", undefined, errors["new-task"])}
          className={fieldClasses(errors["new-task"], "min-w-0 flex-1")}
        />
        <SubmitButton pending={pending}>{he.tasks.add}</SubmitButton>
      </div>
      <FieldError id="new-task" error={errors["new-task"]} />
      <details
        className="group"
        open={Object.keys(errors).some((k) => k !== "new-task") ? true : undefined}
      >
        <summary className="text-ink inline-flex min-h-11 cursor-pointer items-center font-medium">
          {he.planning.moreOptions}
        </summary>
        <div className="space-y-4 pt-2">
          {projects && projects.length > 1 ? (
            <ProjectSelect id="new-task-project" projects={projects} />
          ) : null}
          <div className="space-y-1">
            <label htmlFor="new-task-due" className="block text-sm font-medium">
              {he.tasks.dueOptional}
            </label>
            <input
              id="new-task-due"
              type="date"
              name="due_on"
              aria-invalid={errors["new-task-due"] ? true : undefined}
              aria-describedby={describedBy("new-task-due", undefined, errors["new-task-due"])}
              className={fieldClasses(errors["new-task-due"], "w-auto")}
            />
            <FieldError id="new-task-due" error={errors["new-task-due"]} />
          </div>
          <KindField key={`k${round}`} />
          <TaskPlanFields key={round} today={today} weekStart={weekStart} />
          <RecurrenceFields key={`r${round}`} suffix="new" errors={errors} />
        </div>
      </details>
    </form>
  );
}
