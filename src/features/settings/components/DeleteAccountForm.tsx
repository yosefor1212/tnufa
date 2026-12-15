"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormErrors, SubmitButton, TextField, useFormAction } from "@/components/ui";
import { deleteAccount } from "../actions";

/** Two-step confirmation: open, then type the confirmation word. */
export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const { state, pending, onSubmit, ref } = useFormAction(deleteAccount);

  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        {he.settings.deleteAccount}
      </Button>
    );
  }
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-4">
      <FormErrors result={state} />
      <TextField
        id="confirm"
        label={he.settings.deleteConfirmLabel}
        autoComplete="off"
        required
        error={state?.fieldErrors?.confirm}
      />
      <div className="flex flex-wrap gap-2">
        <SubmitButton pending={pending} variant="danger" pendingText={he.common.loading}>
          {he.settings.deleteAccount}
        </SubmitButton>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}
