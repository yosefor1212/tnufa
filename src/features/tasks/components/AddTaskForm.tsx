"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton } from "@/components/ui";
import { addTask } from "../actions";
import { TaskPlanFields } from "./TaskPlanFields";

export function AddTaskForm({
  itemId,
  today,
  weekStart,
}: {
  itemId: string;
  today: string;
  weekStart: number;
}) {
  const [state, action] = useActionState(addTask.bind(null, itemId), undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Remounts the planning fields after a save, so they start empty again.
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    if (state?.success) setRound(round + 1);
  }

  // After a successful add: clear the field and keep focus there for the next task.
  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      inputRef.current?.focus();
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="space-y-2">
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
          className="border-line focus:border-brand-600 focus:ring-brand-600/20 block min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-base focus:ring-2 focus:outline-none"
        />
        <SubmitButton>{he.tasks.add}</SubmitButton>
      </div>
      <details className="group">
        <summary className="text-brand-700 inline-flex min-h-11 cursor-pointer items-center font-medium">
          {he.planning.moreOptions}
        </summary>
        <div className="space-y-4 pt-2">
          <label className="block space-y-1">
            <span className="text-sm font-medium">{he.tasks.dueOptional}</span>
            <input
              type="date"
              name="due_on"
              className="border-line block min-h-11 rounded-xl border bg-white px-3 text-base"
            />
          </label>
          <TaskPlanFields key={round} today={today} weekStart={weekStart} />
        </div>
      </details>
      <FormMessage message={state?.error} />
    </form>
  );
}
