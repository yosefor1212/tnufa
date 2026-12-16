"use client";

import { useMemo, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, FormMessage, SelectField } from "@/components/ui";
import { PlusIcon } from "@/components/ui/icons";
import { addToToday } from "@/features/tasks";
import { isMineOrUnassigned } from "../logic";
import type { PickerTask } from "../types";

/** "Add to today": pick several open tasks at once, filter by item, mine-only by default. */
export function AddToTodayPicker({ tasks, userId }: { tasks: PickerTask[]; userId: string }) {
  const [open, setOpen] = useState(false);
  const [itemId, setItemId] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const items = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) map.set(t.itemId, t.itemName);
    return [...map];
  }, [tasks]);

  const mine = tasks.filter((t) => isMineOrUnassigned(t, userId));
  const hasOthers = mine.length < tasks.length;
  const visible = (showAll ? tasks : mine).filter((t) => !itemId || t.itemId === itemId);

  const close = () => {
    setOpen(false);
    setSelected(new Set());
    setError(undefined);
  };
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const submit = () =>
    startTransition(async () => {
      const r = await addToToday([...selected]);
      if (r?.error) setError(r.error);
      else close();
    });

  return (
    <>
      <Button
        variant="ghost"
        className="underline underline-offset-4"
        onClick={() => setOpen(true)}
      >
        <PlusIcon width={20} height={20} />
        {he.today.add}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={he.today.picker.title}
        closeLabel={he.today.picker.close}
        footer={
          <Button className="w-full" disabled={!selected.size || pending} onClick={submit}>
            {selected.size
              ? he.today.picker.addSelected(selected.size)
              : he.today.picker.nothingSelected}
          </Button>
        }
      >
        <div className="space-y-3">
          {items.length > 1 ? (
            <SelectField
              id="picker-item"
              label={he.today.picker.filterItem}
              value={itemId}
              onChange={(e) => setItemId(e.currentTarget.value)}
            >
              <option value="">{he.today.picker.allItems}</option>
              {items.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
          ) : null}
          {hasOthers ? (
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                className="accent-brand-600 size-5"
                checked={showAll}
                onChange={(e) => setShowAll(e.currentTarget.checked)}
              />
              {he.today.picker.showAll}
            </label>
          ) : null}
          {!showAll && hasOthers ? (
            <p className="text-muted text-sm">{he.today.picker.mineHint}</p>
          ) : null}

          {visible.length ? (
            <ul className="divide-line divide-y">
              {visible.map((t) => (
                <li key={t.id}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
                    <input
                      type="checkbox"
                      className="accent-brand-600 mt-1 size-5 shrink-0"
                      checked={selected.has(t.id)}
                      onChange={() => toggle(t.id)}
                    />
                    <span className="min-w-0">
                      <span className="block break-words">{t.title}</span>
                      <span className="text-muted block text-sm">{t.itemName}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted py-4 text-center">
              {!showAll && hasOthers ? he.today.picker.emptyMine : he.today.picker.empty}
            </p>
          )}
          <FormMessage message={error} />
        </div>
      </Dialog>
    </>
  );
}
