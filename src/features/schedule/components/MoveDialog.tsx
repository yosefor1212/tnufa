"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, FieldError, FormErrors, describedBy, fieldClasses } from "@/components/ui";
import type { ScheduleTask } from "../types";
import type { MoveResult } from "../actions";

/**
 * The keyboard and screen-reader way to do what dragging does (13א): pick a day and an hour.
 * What was typed stays when the server refuses.
 */
export function MoveDialog({
  task,
  defaultDate,
  onClose,
  onMove,
}: {
  task: ScheduleTask;
  defaultDate: string;
  onClose: () => void;
  onMove: (date: string, time: string | null) => Promise<MoveResult>;
}) {
  const s = he.schedule;
  const [date, setDate] = useState(task.date ?? defaultDate);
  const [time, setTime] = useState(task.at ?? "");
  const [result, setResult] = useState<MoveResult>();
  const [pending, setPending] = useState(false);
  const errors = result?.fieldErrors ?? {};

  return (
    <Dialog open onClose={onClose} title={s.moveTitle(task.title)} closeLabel={he.common.cancel}>
      <form
        noValidate
        className="space-y-4"
        aria-busy={pending}
        onSubmit={async (e) => {
          e.preventDefault();
          setPending(true);
          const r = await onMove(date, time || null);
          setPending(false);
          if (r.error || r.fieldErrors) setResult(r);
          else onClose();
        }}
      >
        <FormErrors result={result} />
        <div className="space-y-1">
          <label htmlFor="move-date" className="block text-sm font-medium">
            {s.dateLabel}
          </label>
          <input
            id="move-date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.currentTarget.value)}
            aria-invalid={errors["move-date"] ? true : undefined}
            aria-describedby={describedBy("move-date", undefined, errors["move-date"])}
            className={fieldClasses(errors["move-date"])}
          />
          <FieldError id="move-date" error={errors["move-date"]} />
        </div>
        <div className="space-y-1">
          <label htmlFor="move-time" className="block text-sm font-medium">
            {s.timeLabel}
          </label>
          <span className="flex gap-2">
            <input
              id="move-time"
              type="time"
              step={300}
              value={time}
              onChange={(e) => setTime(e.currentTarget.value)}
              aria-invalid={errors["move-time"] ? true : undefined}
              aria-describedby={describedBy("move-time", undefined, errors["move-time"])}
              className={fieldClasses(errors["move-time"])}
            />
            {time ? (
              <Button variant="secondary" onClick={() => setTime("")}>
                {s.noTime}
              </Button>
            ) : null}
          </span>
          <FieldError id="move-time" error={errors["move-time"]} />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            {pending ? he.common.saving : s.save}
          </Button>
          <Button variant="secondary" onClick={onClose}>
            {he.common.cancel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
