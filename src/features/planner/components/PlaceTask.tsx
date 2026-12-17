"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, showToast } from "@/components/ui";
import { placeTask } from "../actions";

const p = he.stage2.planner;

/** A date and "שבץ" for one task that has no day yet (uses the calendar's move, so reminders stay right). */
export function PlaceTask({
  taskId,
  title,
  min,
  max,
  defaultDate,
}: {
  taskId: string;
  title: string;
  min: string;
  max: string;
  defaultDate: string;
}) {
  const [date, setDate] = useState(defaultDate);
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const error = (await placeTask(taskId, date))?.error;
          setMessage(error);
          if (!error) showToast(p.placed);
        });
      }}
    >
      <input
        type="date"
        aria-label={p.pickDay(title)}
        value={date}
        min={min}
        max={max}
        onChange={(e) => setDate(e.currentTarget.value)}
        className="border-line min-h-11 rounded-xl border bg-white px-3 text-base"
      />
      <Button type="submit" variant="secondary" aria-label={p.placeLabel(title)} disabled={pending}>
        {p.place}
      </Button>
      <FormMessage message={message} />
    </form>
  );
}
