"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, UpgradeLink, SelectField } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { parkItem, setItemPaused, setItemStage, setItemType } from "../actions";
import { ITEM_STAGES, ITEM_TYPES } from "../filters";
import type { ActionResult } from "../types";

/** Type, stage and pause. Each change is saved immediately (and logged in history). */
export function ItemStatusControls({ item }: { item: ItemRow }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<ActionResult>();

  const run = (fn: () => Promise<ActionResult>) =>
    startTransition(async () => {
      setResult(await fn());
    });

  return (
    <div className="space-y-4" aria-busy={pending}>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          id="type"
          label={he.items.type}
          defaultValue={item.type}
          disabled={pending}
          onChange={(e) => {
            const value = e.currentTarget.value;
            run(() => setItemType(item.id, value));
          }}
        >
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>
              {he.items.types[t]}
            </option>
          ))}
        </SelectField>
        <SelectField
          id="stage"
          label={he.items.stage}
          defaultValue={item.stage}
          disabled={pending}
          onChange={(e) => {
            const value = e.currentTarget.value;
            run(() => setItemStage(item.id, value));
          }}
        >
          {ITEM_STAGES.map((s) => (
            <option key={s} value={s}>
              {he.items.stages[s]}
            </option>
          ))}
        </SelectField>
      </div>
      {item.is_paused ? (
        <p className="rounded-xl bg-orange-50 px-3 py-2 text-orange-900">
          {he.items.pausedNotice(he.items.stages[item.stage])}
        </p>
      ) : null}
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => run(() => setItemPaused(item.id, !item.is_paused))}
      >
        {item.is_paused ? he.items.resume : he.items.pause}
      </Button>
      {!item.parked && !item.archived_at ? (
        <Button
          variant="ghost"
          className="ms-2"
          disabled={pending}
          onClick={() => run(() => parkItem(item.id))}
        >
          {he.parking.park}
        </Button>
      ) : null}
      <FormMessage message={result?.error} />
      <UpgradeLink show={result?.upgrade} />
    </div>
  );
}
