"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import type { MemberRole } from "@/types/database";
import { changeRole, removeMember } from "../actions";
import type { MembersActionResult } from "../types";

/** Owner's controls for one participant: role and removal (with confirmation). */
export function MemberControls({
  itemId,
  userId,
  name,
  role,
}: {
  itemId: string;
  userId: string;
  name: string;
  role: MemberRole;
}) {
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<MembersActionResult>();
  const m = he.members;
  const run = (fn: () => Promise<MembersActionResult>) =>
    startTransition(async () => setResult(await fn()));

  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={pending}>
      <select
        aria-label={m.roleLabel(name)}
        defaultValue={role}
        disabled={pending}
        onChange={(e) => {
          const value = e.currentTarget.value;
          run(() => changeRole(itemId, userId, value));
        }}
        className="border-line min-h-11 rounded-xl border bg-white px-3 text-base"
      >
        <option value="editor">{m.roles.editor}</option>
        <option value="viewer">{m.roles.viewer}</option>
      </select>
      {confirm ? (
        <>
          <span>{m.removeConfirm(name)}</span>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() => run(() => removeMember(itemId, userId))}
          >
            {m.removeYes}
          </Button>
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            {he.common.cancel}
          </Button>
        </>
      ) : (
        <Button
          variant="ghost"
          className="text-red-700"
          aria-label={m.removeLabel(name)}
          onClick={() => setConfirm(true)}
        >
          {m.remove}
        </Button>
      )}
      <FormMessage message={result?.error} />
    </div>
  );
}
