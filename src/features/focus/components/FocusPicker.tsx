"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, cn } from "@/components/ui";
import { FOCUS_LENGTHS, MAX_FOCUS_MINUTES, MIN_FOCUS_MINUTES, validLength } from "../logic";

/**
 * 17ז: how long to focus. Quick choices (10…90) and "זמן אחר" (5–180, a number field with the
 * numeric keypad on a phone). 17ט: a choice (or the field) only picks the length; one big
 * button below everything starts: "התחלה · 25 דקות", updated with the choice.
 */
export function FocusPicker({
  last,
  onStart,
}: {
  last: number | null;
  onStart: (minutes: number) => void;
}) {
  const f = he.focus;
  const lastIsOther = last !== null && !(FOCUS_LENGTHS as readonly number[]).includes(last);
  const [other, setOther] = useState(lastIsOther ? String(last) : "");
  const [chosen, setChosen] = useState<number | "other">(lastIsOther ? "other" : (last ?? 25));
  const [invalid, setInvalid] = useState(false);
  const minutes = chosen === "other" ? validLength(other) : chosen;

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(minutes === null);
        if (minutes !== null) onStart(minutes);
      }}
    >
      <fieldset className="space-y-3">
        <legend className="mb-1 font-medium">{f.lengthLegend}</legend>
        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
          {FOCUS_LENGTHS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={chosen === m}
              onClick={() => {
                setChosen(m);
                setInvalid(false);
              }}
              className={cn(
                "focus-visible:outline-brand-600 inline-flex min-h-11 flex-col items-center justify-center rounded-xl border px-2 text-base leading-tight whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2",
                chosen === m
                  ? "border-brand-700 bg-brand-100 text-brand-900 ring-brand-700 font-semibold ring-2"
                  : "border-line text-ink hover:bg-surface bg-white font-medium",
              )}
            >
              <span>
                {chosen === m ? (
                  <span aria-hidden="true" className="me-1 font-bold">
                    ✓
                  </span>
                ) : null}
                {f.start(m)}
              </span>
              {m === last ? <span className="text-xs font-normal">{f.last}</span> : null}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="focus-other" className="mb-1 block text-sm font-medium">
            {f.other}: {f.otherLabel}
          </label>
          <input
            id="focus-other"
            type="number"
            inputMode="numeric"
            min={MIN_FOCUS_MINUTES}
            max={MAX_FOCUS_MINUTES}
            step={1}
            value={other}
            onFocus={() => setChosen("other")}
            onChange={(e) => {
              setOther(e.target.value);
              setChosen("other");
              setInvalid(false);
            }}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "focus-other-error" : undefined}
            className={cn(
              "focus:border-brand-600 focus:ring-brand-600/20 min-h-11 w-32 rounded-xl border px-3 text-base focus:ring-2 focus:outline-none",
              invalid
                ? "border-red-600 bg-white"
                : chosen === "other"
                  ? "border-brand-700 bg-brand-100"
                  : "border-line bg-white",
            )}
          />
          {invalid ? (
            <p id="focus-other-error" role="alert" className="mt-1 text-sm text-red-700">
              {f.otherInvalid}
            </p>
          ) : null}
        </div>
      </fieldset>
      <Button type="submit" className="min-h-14 w-full text-lg sm:w-auto sm:min-w-72">
        {minutes !== null ? f.startWith(minutes) : f.otherStart}
      </Button>
    </form>
  );
}
