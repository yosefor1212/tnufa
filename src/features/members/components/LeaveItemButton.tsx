"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { leaveItem } from "../actions";

export function LeaveItemButton({ itemId }: { itemId: string }) {
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const m = he.members;
  if (!confirm) {
    return (
      <Button variant="secondary" onClick={() => setConfirm(true)}>
        {m.leave}
      </Button>
    );
  }
  return (
    <div className="space-y-2">
      <p>{m.leaveConfirm}</p>
      <div className="flex gap-2">
        <Button
          variant="danger"
          disabled={pending}
          onClick={() => startTransition(async () => setError((await leaveItem(itemId))?.error))}
        >
          {m.leaveYes}
        </Button>
        <Button variant="secondary" onClick={() => setConfirm(false)}>
          {he.common.cancel}
        </Button>
      </div>
      <FormMessage message={error} />
    </div>
  );
}
