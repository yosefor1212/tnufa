"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, cn } from "@/components/ui";
import { FOCUS_LENGTHS, MAX_FOCUS_MINUTES, MIN_FOCUS_MINUTES, validLength } from "../logic";

/**
 * 17ז: how long to focus. Quick choices (10…90) and "זמן אחר" (5–180, a number field with the
 * numeric keypad on a phone). The last choice on this device is marked and comes first in color.
 */
export function FocusPicker({
  last,
  onStart,
}: {
  last: number | null;
  onStart: (minutes: number) => void;
}) {
  const f = he.focus;
  const [other, setOther] = useState(
    last !== null && !(FOCUS_LENGTHS as readonly number[]).includes(last) ? String(last) : "",
  );
  const [invalid, setInvalid] = useState(false);
  const preferred = last ?? 25;

  return (
    <fieldset className="space-y-3">
      <legend className="mb-1 font-medium">{f.lengthLegend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
        {FOCUS_LENGTHS.map((m) => (
          <Button
            key={m}
            variant={m === preferred ? "primary" : "secondary"}
            onClick={() => onStart(m)}
            className="flex-col gap-0 leading-tight"
          >
            {f.start(m)}
            {m === last ? <span className="text-xs font-normal">{f.last}</span> : null}
          </Button>
        ))}
      </div>
      <form
        noValidate
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const m = validLength(other);
          setInvalid(m === null);
          if (m !== null) onStart(m);
        }}
      >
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
            onChange={(e) => setOther(e.target.value)}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? "focus-other-error" : undefined}
            className={cn(
              "border-line focus:border-brand-600 focus:ring-brand-600/20 min-h-11 w-32 rounded-xl border bg-white px-3 text-base focus:ring-2 focus:outline-none",
              invalid && "border-red-600",
            )}
          />
        </div>
        <Button
          type="submit"
          variant={last !== null && other === String(last) ? "primary" : "secondary"}
        >
          {f.otherStart}
        </Button>
        {invalid ? (
          <p id="focus-other-error" role="alert" className="w-full text-sm text-red-700">
            {f.otherInvalid}
          </p>
        ) : null}
      </form>
    </fieldset>
  );
}
