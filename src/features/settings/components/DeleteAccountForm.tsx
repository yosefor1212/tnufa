"use client";

import { useActionState, useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, SubmitButton, TextField } from "@/components/ui";
import { deleteAccount } from "../actions";

/** Two-step confirmation: open, then type the confirmation word. */
export function DeleteAccountForm() {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState(deleteAccount, undefined);

  if (!open) {
    return (
      <Button variant="danger" onClick={() => setOpen(true)}>
        {he.settings.deleteAccount}
      </Button>
    );
  }
  return (
    <form action={action} className="space-y-4">
      <TextField id="confirm" label={he.settings.deleteConfirmLabel} autoComplete="off" required />
      <FormMessage message={state?.error} />
      <div className="flex flex-wrap gap-2">
        <SubmitButton variant="danger" pendingText={he.common.loading}>
          {he.settings.deleteAccount}
        </SubmitButton>
        <Button variant="secondary" onClick={() => setOpen(false)}>
          {he.common.cancel}
        </Button>
      </div>
    </form>
  );
}
