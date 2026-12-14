"use client";

import { useActionState, useEffect, useRef } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SubmitButton } from "@/components/ui";
import { addTask } from "../actions";

export function AddTaskForm({ itemId }: { itemId: string }) {
  const [state, action] = useActionState(addTask.bind(null, itemId), undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      <label className="text-muted flex items-center gap-2 text-sm">
        <span>{he.tasks.dueOptional}</span>
        <input
          type="date"
          name="due_on"
          className="border-line min-h-10 rounded-lg border bg-white px-2 text-base"
        />
      </label>
      <FormMessage message={state?.error} />
    </form>
  );
}
