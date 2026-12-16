"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, fieldClasses } from "@/components/ui";
import { listMoveTargets, moveTaskToItem } from "../move";

/** "העברה לפריט" (17ו): pick an item and move the task there. */
export function MoveToItem({
  taskId,
  currentItemId,
  onMoved,
}: {
  taskId: string;
  currentItemId: string;
  onMoved: () => void;
}) {
  const m = he.tasks.move;
  const id = useId();
  const [items, setItems] = useState<{ id: string; name: string }[] | null>(null);
  const [target, setTarget] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let live = true;
    void listMoveTargets().then((list) => {
      if (live) setItems(list.filter((i) => i.id !== currentItemId));
    });
    return () => {
      live = false;
    };
  }, [currentItemId]);

  if (!items) return <p className="text-muted">{m.loading}</p>;
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block font-medium">
        {m.label}
      </label>
      <select
        id={id}
        value={target}
        onChange={(e) => setTarget(e.currentTarget.value)}
        className={fieldClasses(undefined)}
      >
        <option value="">{m.choose}</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <p className="text-muted text-sm">{m.note}</p>
      <FormMessage message={error} />
      <Button
        variant="secondary"
        className="w-full"
        disabled={!target || pending}
        onClick={() =>
          startTransition(async () => {
            const r = await moveTaskToItem(taskId, target);
            if (r?.error) setError(r.error);
            else onMoved();
          })
        }
      >
        {pending ? he.common.saving : m.submit}
      </Button>
    </div>
  );
}
