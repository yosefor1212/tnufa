"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  FormErrors,
  SubmitButton,
  TextAreaField,
  TextField,
  useFormAction,
} from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { updateItemDetails } from "../actions";
import { LinkifiedText } from "./LinkifiedText";
import { TagList } from "./TagList";

/** Shows name, description and notes (links clickable); editors can switch to an edit form. */
export function ItemDetailsSection({ item, canEdit }: { item: ItemRow; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const { state, pending, onSubmit, ref } = useFormAction(updateItemDetails.bind(null, item.id));
  // After a successful save the page re-renders with a new updated_at, which
  // remounts this component (see `key` in ItemDetailView) and closes the form.

  if (!editing) {
    return (
      <div className="space-y-4">
        {item.description ? <p className="text-lg">{item.description}</p> : null}
        {item.tags?.length ? <TagList tags={item.tags} /> : null}
        <div>
          <h3 className="text-muted mb-1 text-sm font-medium">{he.items.notes}</h3>
          {item.notes ? (
            <LinkifiedText text={item.notes} />
          ) : (
            <p className="text-muted">{he.items.noNotes}</p>
          )}
        </div>
        {canEdit ? (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {he.common.edit}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <TextField
        id="name"
        label={he.items.name}
        defaultValue={item.name}
        required
        maxLength={120}
        error={state?.fieldErrors?.name}
      />
      <TextField
        id="description"
        label={he.items.description}
        hint={he.items.descriptionHint}
        defaultValue={item.description ?? ""}
        maxLength={500}
      />
      {item.tags !== undefined ? (
        <TextField
          id="tags"
          label={he.items.tags.label}
          hint={he.items.tags.hint}
          defaultValue={item.tags.join(", ")}
          maxLength={400}
          error={state?.fieldErrors?.tags}
        />
      ) : null}
      <TextAreaField
        id="notes"
        label={he.items.notes}
        hint={he.items.notesHint}
        rows={8}
        defaultValue={item.notes ?? ""}
      />
      <div className="flex gap-2">
        <SubmitButton pending={pending}>{he.common.save}</SubmitButton>
        <Button variant="secondary" onClick={() => setEditing(false)}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}
