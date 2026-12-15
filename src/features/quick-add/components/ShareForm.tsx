"use client";

import Link from "next/link";
import { useState } from "react";
import { he } from "@/lib/i18n/he";
import {
  FormErrors,
  FormMessage,
  SelectField,
  SubmitButton,
  TextAreaField,
  TextField,
  buttonClasses,
  useFormAction,
} from "@/components/ui";
import { saveShared } from "../share-actions";
import type { Shared } from "../share";

/** What another app shared (15ב): save it as a new idea, or as a task on one of my items. */
export function ShareForm({
  shared,
  items,
}: {
  shared: Shared;
  items: { id: string; name: string }[];
}) {
  const s = he.share;
  const { state, pending, onSubmit, ref } = useFormAction(saveShared);
  const [as, setAs] = useState<"idea" | "task">("idea");
  const errors = state?.fieldErrors ?? {};

  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <FormMessage message={state?.error} />
      <input type="hidden" name="url" value={shared.url ?? ""} />
      <fieldset>
        <legend className="mb-1 font-medium">{s.as}</legend>
        <div className="flex flex-wrap gap-x-5">
          {(["idea", "task"] as const).map((v) => (
            <label key={v} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="as"
                value={v}
                checked={as === v}
                onChange={() => setAs(v)}
                className="accent-brand-700 size-5"
              />
              {v === "idea" ? s.asIdea : s.asTask}
            </label>
          ))}
        </div>
      </fieldset>
      {as === "task" ? (
        items.length ? (
          <SelectField
            id="share-item"
            name="item"
            label={s.item}
            error={errors["share-item"]}
            defaultValue=""
          >
            <option value="">{s.chooseItem}</option>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </SelectField>
        ) : (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900">{s.noItems}</p>
        )
      ) : null}
      <TextField
        id="share-name"
        name="name"
        label={as === "task" ? s.taskName : s.name}
        hint={as === "task" && shared.url ? s.taskHint : undefined}
        defaultValue={shared.name}
        maxLength={as === "task" ? 200 : 120}
        error={errors["share-name"]}
      />
      {as === "idea" ? (
        <TextAreaField
          id="share-details"
          name="details"
          label={s.details}
          hint={s.detailsHint}
          defaultValue={shared.details}
          rows={4}
          maxLength={2000}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} disabled={as === "task" && !items.length}>
          {s.save}
        </SubmitButton>
        <Link href="/today" className={buttonClasses("secondary")}>
          {s.cancel}
        </Link>
      </div>
    </form>
  );
}
