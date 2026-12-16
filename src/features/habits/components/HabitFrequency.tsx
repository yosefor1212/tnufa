"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { FieldError, TimeChips, describedBy } from "@/components/ui";
import type { FieldErrors } from "@/lib/forms";
import { Stepper } from "./Stepper";

const MODES = ["once", "perDay", "perWeek", "days"] as const;
type Mode = (typeof MODES)[number];

const CHIP =
  "border-line has-[:checked]:bg-brand-900 has-[:checked]:border-brand-900 has-[:focus-visible]:outline-brand-700 flex min-h-11 cursor-pointer items-center rounded-full border px-4 font-medium has-[:checked]:text-white has-[:focus-visible]:outline-2";

/**
 * 17ז: "how often" in "new habit": four chips, then only what that choice needs: − / + for times a
 * day or a week, the days of the week, and optional hours. Sent as the task form's repeat fields.
 */
export function HabitFrequency({ errors = {} }: { errors?: FieldErrors }) {
  const h = he.habits;
  const r = he.planning.recurrence;
  const [mode, setMode] = useState<Mode>("once");
  const [perDay, setPerDay] = useState(2);
  const [perWeek, setPerWeek] = useState(3);
  const daysId = "repeat-days-new";

  return (
    <div className="border-line space-y-4 rounded-2xl border p-3">
      <fieldset>
        <legend className="mb-2 font-semibold">{h.modeLegend}</legend>
        <div className="flex flex-wrap gap-2">
          {MODES.map((m) => (
            <label key={m} className={CHIP}>
              <input
                type="radio"
                name="habit_mode"
                value={m}
                checked={mode === m}
                onChange={() => setMode(m)}
                className="sr-only"
              />
              {h.modes[m]}
            </label>
          ))}
        </div>
      </fieldset>
      <input type="hidden" name="repeat" value={mode === "days" ? "weekly" : "daily"} />
      <input type="hidden" name="repeat_every" value="1" />
      <input type="hidden" name="repeat_habit" value="1" />
      {mode === "perDay" ? (
        <Stepper
          label={h.perDayLabel}
          name="repeat_per_day"
          value={perDay}
          min={2}
          max={12}
          onChange={setPerDay}
        />
      ) : null}
      {mode === "perWeek" ? (
        <Stepper
          label={h.perWeekLabel}
          name="repeat_per_week"
          value={perWeek}
          min={1}
          max={6}
          onChange={setPerWeek}
          hint={h.perWeekHint}
        />
      ) : null}
      {mode === "days" ? (
        <fieldset
          id={daysId}
          tabIndex={-1}
          aria-invalid={errors[daysId] ? true : undefined}
          aria-describedby={describedBy(daysId, undefined, errors[daysId])}
        >
          <legend className="text-sm font-medium">{r.days}</legend>
          <input type="hidden" name="repeat_days_shown" value="1" />
          <div className="flex flex-wrap gap-1">
            {he.weekdays.map((name, d) => (
              <label
                key={name}
                className="border-line has-[:checked]:bg-brand-900 has-[:focus-visible]:outline-brand-700 flex size-11 items-center justify-center rounded-full border font-medium has-[:checked]:text-white has-[:focus-visible]:outline-2"
              >
                <input
                  type="checkbox"
                  name="repeat_days"
                  value={d}
                  aria-label={`${r.dayShort[d]} (${name})`}
                  className="sr-only"
                />
                <span aria-hidden="true">{r.dayShort[d]}</span>
              </label>
            ))}
          </div>
          <FieldError id={daysId} error={errors[daysId]} />
        </fieldset>
      ) : null}
      {mode !== "perWeek" ? (
        <TimeChips id="repeat-times-new" name="repeat_times" error={errors["repeat-times-new"]} />
      ) : null}
      <p className="text-muted text-sm">{r.startsToday}</p>
    </div>
  );
}
