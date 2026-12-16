"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { he } from "@/lib/i18n/he";
import { FieldError, describedBy, fieldClasses } from "./Field";

const MAX_HOURS = 12;

/**
 * 17ז: hours as chips. "+ הוספת שעה" opens the system time picker; each hour is a chip that a
 * click removes. The form gets them as one field ("08:00, 20:00"), as before.
 */
export function TimeChips({
  id,
  name,
  initial = [],
  error,
  disabled = false,
}: {
  id: string;
  name: string;
  initial?: string[];
  error?: string | null;
  disabled?: boolean;
}) {
  const r = he.planning.recurrence;
  const [hours, setHours] = useState<string[]>(() => [...new Set(initial)].sort());
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const hint = `${id}-hint`;

  const add = () => {
    const time = draft.slice(0, 5);
    if (!/^\d{2}:\d{2}$/.test(time)) return;
    if (hours.includes(time)) {
      setNote(r.hourExists);
      return;
    }
    setHours((h) => [...h, time].sort());
    setDraft("");
    setNote(null);
    setAdding(false);
    requestAnimationFrame(() => addButton.current?.focus());
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setAdding(false);
      requestAnimationFrame(() => addButton.current?.focus());
    }
  };

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy(id, r.hoursHint, error)}
      className="space-y-2"
    >
      <legend className="text-sm font-medium">{r.hoursLegend}</legend>
      <input type="hidden" name={name} value={hours.join(", ")} />
      {hours.length ? (
        <ul className="flex flex-wrap gap-2">
          {hours.map((t) => (
            <li key={t}>
              <button
                type="button"
                aria-label={r.removeHour(t)}
                data-icon-ok
                onClick={() => {
                  setHours((h) => h.filter((x) => x !== t));
                  requestAnimationFrame(() => addButton.current?.focus());
                }}
                className="border-line bg-surface hover:border-brand-700 focus-visible:outline-brand-700 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-medium focus-visible:outline-2"
              >
                <bdi dir="ltr">{t}</bdi>
                <span aria-hidden="true">✕</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {adding ? (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label htmlFor={`${id}-new`} className="block text-sm font-medium">
              {r.newHour}
            </label>
            <input
              id={`${id}-new`}
              type="time"
              dir="ltr"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.currentTarget.value)}
              onKeyDown={onKey}
              className={fieldClasses(null, "w-36")}
            />
          </div>
          <button
            type="button"
            onClick={add}
            className="bg-brand-700 hover:bg-brand-800 min-h-11 rounded-full px-5 font-semibold text-white"
          >
            {r.addThisHour}
          </button>
        </div>
      ) : hours.length < MAX_HOURS ? (
        <button
          ref={addButton}
          type="button"
          onClick={() => setAdding(true)}
          className="text-brand-800 hover:bg-brand-50 border-brand-700/40 min-h-11 rounded-full border border-dashed px-4 font-semibold"
        >
          {r.addHour}
        </button>
      ) : null}
      <p id={hint} className="text-muted text-sm">
        {r.hoursHint}
      </p>
      {note ? (
        <p role="status" className="text-sm text-amber-800">
          {note}
        </p>
      ) : null}
      <FieldError id={id} error={error} />
    </fieldset>
  );
}
