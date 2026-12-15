"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  Card,
  FormErrors,
  SelectField,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { createItem } from "../actions";
import { ITEM_TYPES } from "../filters";

export function NewItemForm({ startOpen = false }: { startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const { state, pending, onSubmit, ref } = useFormAction(createItem);

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <PlusIcon width={20} height={20} />
        {he.items.add}
      </Button>
    );
  }
  return (
    <Card className="mb-6 w-full">
      <h2 className="mb-4 text-lg font-semibold">{he.items.addTitle}</h2>
      <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
        <FormErrors result={state} />
        <TextField
          id="new-name"
          name="name"
          label={he.items.name}
          required
          maxLength={120}
          autoFocus
          error={state?.fieldErrors?.["new-name"]}
        />
        <SelectField id="new-type" name="type" label={he.items.type} defaultValue="idea">
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>
              {he.items.types[t]}
            </option>
          ))}
        </SelectField>
        <TextField
          id="new-description"
          name="description"
          label={he.items.description}
          hint={he.items.descriptionHint}
          maxLength={500}
        />
        <div className="flex gap-2">
          <SubmitButton pending={pending}>{he.items.create}</SubmitButton>
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {he.common.cancel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
