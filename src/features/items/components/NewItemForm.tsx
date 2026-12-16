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

/** A template choice (12ה), built on the server: "b:<key>" built-in, "u:<id>" mine. */
export type NewItemTemplate = { value: string; name: string; taskCount: number; mine: boolean };

export function NewItemForm({
  startOpen = false,
  templates = [],
}: {
  startOpen?: boolean;
  templates?: NewItemTemplate[];
}) {
  const [open, setOpen] = useState(startOpen);
  const { state, pending, onSubmit, ref } = useFormAction(createItem);

  if (!open) {
    return (
      <>
        {/* 18: on a phone the "+" in the bottom bar is the main way in, so here it is a quiet button */}
        <Button variant="secondary" className="md:hidden" onClick={() => setOpen(true)}>
          <PlusIcon width={20} height={20} />
          {he.items.add}
        </Button>
        <Button className="max-md:hidden" onClick={() => setOpen(true)}>
          <PlusIcon width={20} height={20} />
          {he.items.add}
        </Button>
      </>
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
        {templates.length ? (
          <SelectField
            id="new-template"
            name="template"
            label={he.templates.pickerLabel}
            hint={he.templates.pickerHint}
            defaultValue=""
          >
            <option value="">{he.templates.none}</option>
            {[false, true].map((mine) =>
              templates.some((t) => t.mine === mine) ? (
                <optgroup
                  key={String(mine)}
                  label={mine ? he.templates.mineGroup : he.templates.builtinGroup}
                >
                  {templates
                    .filter((t) => t.mine === mine)
                    .map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.name} ({he.templates.taskCount(t.taskCount)})
                      </option>
                    ))}
                </optgroup>
              ) : null,
            )}
          </SelectField>
        ) : null}
        <fieldset aria-describedby="new-start-hint">
          <legend className="mb-1 font-medium">{he.items.startNow.legend}</legend>
          <div className="flex flex-col gap-1 sm:flex-row sm:gap-4">
            {(["wait", "now"] as const).map((v) => (
              <label key={v} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="start"
                  value={v}
                  defaultChecked={v === "wait"}
                  className="accent-brand-700 size-5"
                />
                {v === "now" ? he.items.startNow.yes : he.items.startNow.wait}
              </label>
            ))}
          </div>
          <p id="new-start-hint" className="text-muted text-sm">
            {he.items.startNow.hint}
          </p>
        </fieldset>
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
