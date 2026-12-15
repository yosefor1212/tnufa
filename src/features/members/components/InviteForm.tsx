"use client";

import { useEffect } from "react";
import { he } from "@/lib/i18n/he";
import {
  UpgradeLink,
  FormErrors,
  FormMessage,
  SelectField,
  SubmitButton,
  TextField,
  useFormAction,
} from "@/components/ui";
import { inviteMember } from "../actions";
import { CopyLinkButton } from "./CopyLinkButton";

export function InviteForm({ itemId }: { itemId: string }) {
  const { state, pending, onSubmit, ref } = useFormAction(inviteMember.bind(null, itemId));
  const m = he.members;
  // After a sent invitation the email field is cleared for the next one (errors keep it).
  useEffect(() => {
    if (state?.success) ref.current?.reset();
  }, [state, ref]);
  return (
    <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-3">
      <FormErrors result={state} />
      <UpgradeLink show={state?.upgrade} />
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
          error={state?.fieldErrors?.["invite-email"]}
        />
        <SelectField id="invite-role" name="role" label={m.inviteRole} defaultValue="editor">
          <option value="editor">{m.roles.editor}</option>
          <option value="viewer">{m.roles.viewer}</option>
        </SelectField>
      </div>
      <p className="text-muted text-sm">
        {m.roles.editor}: {m.roleHints.editor} {m.roles.viewer}: {m.roleHints.viewer}
      </p>
      <FormMessage tone="success" message={state?.success} />
      {state?.inviteLink ? <CopyLinkButton link={state.inviteLink} /> : null}
      <SubmitButton pending={pending}>{m.inviteButton}</SubmitButton>
    </form>
  );
}
