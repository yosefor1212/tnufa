"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { addToToday } from "@/features/tasks";
import type { PickerTask } from "../types";

/** Empty day: "pick 3 tasks for today" with up to three suggestions, one tap each. */
export function TodaySuggestions({ tasks, more }: { tasks: PickerTask[]; more: React.ReactNode }) {
  const d = he.today.design;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <section aria-labelledby="pick-three" className="border-line rounded-3xl border bg-white p-5">
      <h2 id="pick-three" className="text-ink text-xl font-bold">
        {d.pickThree}
      </h2>
      <p className="text-muted mt-1">{d.pickThreeBody}</p>
      <ul className="mt-4 space-y-2">
        {tasks.map((t) => (
          <li
            key={t.id}
            className="bg-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-2"
          >
            <span className="min-w-0">
              <span className="text-ink block font-medium break-words">{t.title}</span>
              <span className="text-muted block text-sm">{t.itemName}</span>
            </span>
            <Button
              variant="secondary"
              className="shrink-0"
              disabled={pending}
              aria-label={d.suggestionAdd(t.title)}
              onClick={() =>
                startTransition(async () => setError((await addToToday([t.id]))?.error))
              }
            >
              {he.today.add}
            </Button>
          </li>
        ))}
      </ul>
      <FormMessage message={error} />
      <div className="mt-4">{more}</div>
    </section>
  );
}
