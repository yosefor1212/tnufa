"use client";

import { useActionState, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, SubmitButton, TextField } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { updateItemDetails } from "../actions";
import { LinkifiedText } from "./LinkifiedText";

/** Shows name, description and notes (links clickable); editors can switch to an edit form. */
export function ItemDetailsSection({ item, canEdit }: { item: ItemRow; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState(updateItemDetails.bind(null, item.id), undefined);
  // After a successful save the page re-renders with a new updated_at, which
  // remounts this component (see `key` in ItemDetailView) and closes the form.

  if (!editing) {
    return (
      <div className="space-y-4">
        {item.description ? <p className="text-lg">{item.description}</p> : null}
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
    <form action={action} className="space-y-4">
      <TextField
        id="name"
        label={he.items.name}
        defaultValue={item.name}
        required
        maxLength={120}
      />
      <TextField
        id="description"
        label={he.items.description}
        hint={he.items.descriptionHint}
        defaultValue={item.description ?? ""}
        maxLength={500}
      />
      <div className="space-y-1">
        <label htmlFor="notes" className="block text-sm font-medium">
          {he.items.notes}
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={8}
          defaultValue={item.notes ?? ""}
          aria-describedby="notes-hint"
          className="border-line focus:border-brand-600 focus:ring-brand-600/20 block w-full rounded-xl border bg-white p-3 text-base focus:ring-2 focus:outline-none"
        />
        <p id="notes-hint" className="text-muted text-sm">
          {he.items.notesHint}
        </p>
      </div>
      <FormMessage message={state?.error} />
      <div className="flex gap-2">
        <SubmitButton>{he.common.save}</SubmitButton>
        <Button variant="secondary" onClick={() => setEditing(false)}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}
