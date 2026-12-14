"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { saveWeeklyFocus } from "../actions";
import type { ReviewData } from "../types";

const MAX = 3;

/** Pick up to 3 focus items for the coming week. */
export function FocusPicker({
  weekOf,
  candidates,
  initial,
}: {
  weekOf: string;
  candidates: ReviewData["candidates"];
  initial: string[];
}) {
  const [chosen, setChosen] = useState<string[]>(initial);
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<{ error?: string; success?: string }>();
  const r = he.review;

  const toggle = (id: string) =>
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(0, MAX)));

  return (
    <div className="space-y-3">
      <fieldset>
        <legend className="sr-only">{r.focus}</legend>
        <ul className="space-y-1">
          {candidates.map((c) => {
            const checked = chosen.includes(c.id);
            return (
              <li key={c.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    className="accent-brand-600 size-5"
                    checked={checked}
                    disabled={!checked && chosen.length >= MAX}
                    onChange={() => toggle(c.id)}
                  />
                  <span>
                    {c.name}
                    {c.parked ? <span className="text-muted text-sm"> {r.parkedTag}</span> : null}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      <p className="text-muted text-sm" aria-live="polite">
        {r.focusCount(chosen.length)}
      </p>
      <Button
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setResult(await saveWeeklyFocus(weekOf, chosen));
          })
        }
      >
        {r.focusSave}
      </Button>
      <FormMessage message={result?.error} />
      <FormMessage tone="success" message={result?.success} />
    </div>
  );
}
