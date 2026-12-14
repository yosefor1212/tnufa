"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { acceptInvite } from "../actions";

export function AcceptInviteButton({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="space-y-3">
      <Button
        className="w-full"
        disabled={pending}
        onClick={() => startTransition(async () => setError((await acceptInvite(token))?.error))}
      >
        {pending ? he.common.loading : he.invite.accept}
      </Button>
      <FormMessage message={error} />
    </div>
  );
}
