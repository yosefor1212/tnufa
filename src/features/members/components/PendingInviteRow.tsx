"use client";

import { useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button } from "@/components/ui";
import { cancelInvite } from "../actions";
import type { PendingInvite } from "../types";
import { CopyLinkButton } from "./CopyLinkButton";

export function PendingInviteRow({
  itemId,
  invite,
  untilText,
}: {
  itemId: string;
  invite: PendingInvite;
  untilText: string;
}) {
  const [pending, startTransition] = useTransition();
  const m = he.members;
  const role = m.roles[invite.role];
  return (
    <li className="space-y-2 py-2" aria-busy={pending}>
      <p className="break-all">
        {invite.expired
          ? m.expiredLine(invite.email, role)
          : m.pendingLine(invite.email, role, untilText)}
      </p>
      <div className="flex flex-wrap gap-2">
        {!invite.expired ? <CopyLinkButton link={invite.link} /> : null}
        <Button
          variant="ghost"
          aria-label={m.cancelInviteLabel(invite.email)}
          disabled={pending}
          onClick={() => startTransition(async () => void (await cancelInvite(itemId, invite.id)))}
        >
          {m.cancelInvite}
        </Button>
      </div>
    </li>
  );
}
