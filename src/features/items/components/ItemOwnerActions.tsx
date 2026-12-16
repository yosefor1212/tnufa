"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, UpgradeLink } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { deleteItem, setItemArchived } from "../actions";
import { setItemNotRelevant } from "../order-actions";
import type { ActionResult } from "../types";

/** Archive / restore / delete. Shown to the owner only; the database enforces it too. */
export function ItemOwnerActions({ item }: { item: ItemRow }) {
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ActionResult>();
  const run = (fn: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setResult(await fn());
    });
  const archived = Boolean(item.archived_at);
  const notRelevant = Boolean(item.not_relevant_at);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => run(() => setItemArchived(item.id, !archived))}
        >
          {archived
            ? notRelevant
              ? he.stage1.notRelevant.restore
              : he.items.restore
            : he.items.archive}
        </Button>
        {archived ? null : (
          <Button
            variant="secondary"
            disabled={pending}
            onClick={() => run(() => setItemNotRelevant(item.id, true))}
          >
            {he.stage1.notRelevant.button}
          </Button>
        )}
      </div>
      {archived ? null : <p className="text-muted text-sm">{he.stage1.notRelevant.hint}</p>}
      <div className="border-line border-t pt-4">
        {confirming ? (
          <div className="space-y-3">
            <p className="text-muted">{he.items.deleteIntro}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="danger"
                disabled={pending}
                onClick={() => run(() => deleteItem(item.id))}
              >
                {he.items.deleteConfirm}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)}>
                {he.common.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" className="text-late" onClick={() => setConfirming(true)}>
            {he.items.deleteItem}
          </Button>
        )}
      </div>
      <FormMessage message={result?.error} />
      <UpgradeLink show={result?.upgrade} />
    </div>
  );
}
