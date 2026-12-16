"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, TextField } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { setItemFocus } from "../order-actions";
import type { ActionResult } from "../types";

/** "בפוקוס עכשיו" (18): put the item at the top of every list, optionally until a date. */
export function FocusControl({ item, inFocus }: { item: ItemRow; inFocus: boolean }) {
  const t = he.stage1.focus;
  const [pending, startTransition] = useTransition();
  const [until, setUntil] = useState(item.focus_until ?? "");
  const [result, setResult] = useState<ActionResult>();
  const run = (on: boolean) =>
    startTransition(async () => {
      setResult(await setItemFocus(item.id, on, until || null));
    });

  return (
    <div className="space-y-3">
      <p className="text-muted">{t.intro}</p>
      <TextField
        id="focus_until"
        type="date"
        label={t.untilLabel}
        value={until}
        onChange={(e) => setUntil(e.currentTarget.value)}
        error={result?.fieldErrors?.focus_until}
      />
      <div className="flex flex-wrap gap-2">
        {inFocus ? (
          <>
            <Button variant="secondary" disabled={pending} onClick={() => run(true)}>
              {t.save}
            </Button>
            <Button variant="secondary" disabled={pending} onClick={() => run(false)}>
              {t.off}
            </Button>
          </>
        ) : (
          <Button variant="secondary" disabled={pending} onClick={() => run(true)}>
            {t.on}
          </Button>
        )}
      </div>
      <FormMessage message={result?.error} />
      <FormMessage tone="success" message={result?.success} />
    </div>
  );
}
