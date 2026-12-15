"use client";

import { useState, type InputHTMLAttributes, type ReactNode } from "react";
import { numberInside, parseNumberInput } from "@/lib/forms";
import { he } from "@/lib/i18n/he";
import { Button } from "./Button";
import { FieldShell, describedBy, fieldClasses } from "./Field";

/**
 * A number field (decimal keyboard on phones). When a number was written with words
 * ("25 לידים"), it offers to keep only the number. `suffix` sits beside the field ("מתוך 10 לקוחות").
 */
export function NumberField({
  id,
  label,
  hint,
  error,
  suffix,
  defaultValue,
  onValueChange,
  className,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, "defaultValue" | "value" | "type"> & {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string | null;
  suffix?: ReactNode;
  defaultValue?: string | number | null;
  onValueChange?: (value: string) => void;
}) {
  const [value, setValue] = useState(defaultValue == null ? "" : String(defaultValue));
  const set = (v: string) => {
    setValue(v);
    onValueChange?.(v);
  };
  const parsed = parseNumberInput(value);
  const suggestion = !parsed.ok ? numberInside(value) : null;
  const suggestionId = `${id}-suggestion`;

  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div className="flex items-center gap-2">
        <input
          id={id}
          name={props.name ?? id}
          inputMode="decimal"
          value={value}
          onChange={(e) => set(e.currentTarget.value)}
          aria-describedby={
            [describedBy(id, hint, error), suggestion !== null ? suggestionId : null]
              .filter(Boolean)
              .join(" ") || undefined
          }
          aria-invalid={error ? true : undefined}
          className={fieldClasses(error, className)}
          {...props}
        />
        {suffix ? <span className="text-muted shrink-0 text-sm">{suffix}</span> : null}
      </div>
      {suggestion !== null ? (
        <div id={suggestionId} className="flex flex-wrap items-center gap-2 text-sm">
          <span>{he.forms.numberFound(value.trim())}</span>
          <Button
            variant="secondary"
            className="min-h-11 px-3"
            onClick={() => set(String(suggestion))}
          >
            {he.forms.useNumber(String(suggestion))}
          </Button>
        </div>
      ) : null}
    </FieldShell>
  );
}
