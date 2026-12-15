"use client";

import { useEffect, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  Dialog,
  FieldError,
  FormErrors,
  TextField,
  describedBy,
  fieldClasses,
  useFormAction,
} from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { RecurrenceFields } from "@/features/tasks";
import { listEditableItems } from "@/features/quick-add";
import { createHabit } from "../actions";

type Target = Awaited<ReturnType<typeof listEditableItems>>;

/** "הרגל חדש" (17ב): name, how often, and (optionally) an item. "כללי" when none is chosen. */
export function NewHabit() {
  const h = he.habits;
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon width={20} height={20} />
        {h.new}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={h.new} closeLabel={he.common.close}>
        {open ? <NewHabitForm onDone={() => setOpen(false)} /> : null}
      </Dialog>
    </>
  );
}

function NewHabitForm({ onDone }: { onDone: () => void }) {
  const h = he.habits;
  const { state, pending, onSubmit, ref } = useFormAction(createHabit);
  const [target, setTarget] = useState<Target | null>(null);
  const [, startTransition] = useTransition();
  const errors = state?.fieldErrors ?? {};

  useEffect(() => {
    startTransition(async () => setTarget(await listEditableItems()));
  }, []);
  useEffect(() => {
    if (state?.success) onDone();
  }, [state, onDone]);

  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4 pb-2" aria-busy={pending}>
      <FormErrors result={state} />
      <TextField
        id="new-task"
        name="title"
        label={h.nameLabel}
        placeholder={h.namePlaceholder}
        maxLength={200}
        required
        autoFocus
        error={errors["new-task"]}
      />
      <RecurrenceFields suffix="new" habit errors={errors} />
      <div className="space-y-1">
        <label htmlFor="habit-item" className="block text-sm font-medium">
          {h.itemLabel}
        </label>
        <select
          id="habit-item"
          name="item"
          key={target?.generalId ?? "loading"}
          defaultValue={target?.generalId ?? ""}
          aria-invalid={errors["habit-item"] ? true : undefined}
          aria-describedby={describedBy("habit-item", undefined, errors["habit-item"])}
          className={fieldClasses(errors["habit-item"])}
        >
          {target?.generalId ? null : <option value="">{h.generalOption}</option>}
          {(target?.items ?? []).map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
            </option>
          ))}
        </select>
        <FieldError id="habit-item" error={errors["habit-item"]} />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? he.common.saving : h.create}
      </Button>
    </form>
  );
}
