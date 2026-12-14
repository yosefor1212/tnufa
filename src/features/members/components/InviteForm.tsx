"use client";

import { useActionState } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SelectField, SubmitButton, TextField } from "@/components/ui";
import { inviteMember } from "../actions";
import { CopyLinkButton } from "./CopyLinkButton";

export function InviteForm({ itemId }: { itemId: string }) {
  const [state, action] = useActionState(inviteMember.bind(null, itemId), undefined);
  const m = he.members;
  return (
    <form action={action} className="space-y-3">
      <h3 className="font-semibold">{m.inviteTitle}</h3>
      <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
        <TextField
          id="invite-email"
          name="email"
          type="email"
          label={m.inviteEmail}
          autoComplete="off"
          inputMode="email"
          dir="ltr"
          required
        />
        <SelectField id="invite-role" name="role" label={m.inviteRole} defaultValue="editor">
          <option value="editor">{m.roles.editor}</option>
          <option value="viewer">{m.roles.viewer}</option>
        </SelectField>
      </div>
      <p className="text-muted text-sm">
        {m.roles.editor}: {m.roleHints.editor} {m.roles.viewer}: {m.roleHints.viewer}
      </p>
      <FormMessage message={state?.error} />
      <FormMessage tone="success" message={state?.success} />
      {state?.inviteLink ? <CopyLinkButton link={state.inviteLink} /> : null}
      <SubmitButton>{m.inviteButton}</SubmitButton>
    </form>
  );
}
