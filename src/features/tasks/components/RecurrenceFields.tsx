"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { FieldError, TimeChips, describedBy, fieldClasses } from "@/components/ui";
import type { FieldErrors } from "@/lib/forms";
import {
  RECURRENCE_FREQS,
  type Recurrence,
  type RecurrenceFreq,
  type SeriesStats,
} from "@/lib/planning";
import { SeriesStatsLine } from "./SeriesStatsLine";

/**
 * "Repeat" fields of a task form (11a): how often, which days, which day of the month,
 * several times a day. Editing a repeating task asks: only this one, or this and all that follow.
 */
export function RecurrenceFields({
  suffix,
  initial,
  errors = {},
  habit = false,
  stats = null,
}: {
  suffix: string;
  initial?: Recurrence | null;
  errors?: FieldErrors;
  /** The "new habit" form (17ב): always repeats, always a habit, starts daily. */
  habit?: boolean;
  /** Stage 1 part 2: how the series is going (shown only for a repeating task). */
  stats?: SeriesStats | null;
}) {
  const r = he.planning.recurrence;
  const [freq, setFreq] = useState<RecurrenceFreq | "">(initial?.freq ?? (habit ? "daily" : ""));
  const [scope, setScope] = useState<"this" | "following">("this");
  const editingSeries = Boolean(initial);
  // "Only this time" leaves the rule as it is: its fields are shown but not editable.
  const ruleLocked = editingSeries && scope === "this";
  const ids = {
    freq: `repeat-${suffix}`,
    every: `repeat-every-${suffix}`,
    days: `repeat-days-${suffix}`,
    monthDay: `repeat-month-day-${suffix}`,
    times: `repeat-times-${suffix}`,
    until: `repeat-until-${suffix}`,
  };

  return (
    <fieldset className="border-line space-y-3 rounded-2xl border p-3">
      <legend className="px-1 font-semibold">{r.legend}</legend>
      {editingSeries ? <SeriesStatsLine stats={stats} /> : null}
      {editingSeries ? (
        <fieldset>
          <legend className="text-sm font-medium">{r.scopeLegend}</legend>
          <div className="flex flex-wrap gap-x-4">
            {(["this", "following"] as const).map((s) => (
              <label key={s} className="flex min-h-11 items-center gap-2">
                <input
                  type="radio"
                  name="repeat_scope"
                  value={s}
                  checked={scope === s}
                  onChange={() => setScope(s)}
                  className="accent-brand-700 size-5"
                />
                {s === "this" ? r.scopeThis : r.scopeFollowing}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="space-y-1">
        <label htmlFor={ids.freq} className="sr-only">
          {r.legend}
        </label>
        <select
          id={ids.freq}
          name="repeat"
          value={freq}
          disabled={ruleLocked}
          onChange={(e) => setFreq(e.currentTarget.value as RecurrenceFreq | "")}
          className={fieldClasses(null, "w-auto")}
        >
          {habit ? null : <option value="">{editingSeries ? r.stop : r.none}</option>}
          {RECURRENCE_FREQS.map((f) => (
            <option key={f} value={f}>
              {r.freq[f]}
            </option>
          ))}
        </select>
      </div>
      {freq && !ruleLocked ? (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label htmlFor={ids.every} className="block text-sm font-medium">
                {r.every} ({r.unit[freq]})
              </label>
              <input
                id={ids.every}
                name="repeat_every"
                inputMode="numeric"
                defaultValue={initial?.interval ?? 1}
                aria-invalid={errors[ids.every] ? true : undefined}
                aria-describedby={describedBy(ids.every, undefined, errors[ids.every])}
                className={fieldClasses(errors[ids.every], "w-24")}
              />
              <FieldError id={ids.every} error={errors[ids.every]} />
            </div>
            {freq === "monthly" ? (
              <div className="space-y-1">
                <label htmlFor={ids.monthDay} className="block text-sm font-medium">
                  {r.monthDay}
                </label>
                <input
                  id={ids.monthDay}
                  name="repeat_month_day"
                  inputMode="numeric"
                  defaultValue={initial?.monthDay ?? ""}
                  aria-invalid={errors[ids.monthDay] ? true : undefined}
                  aria-describedby={describedBy(ids.monthDay, undefined, errors[ids.monthDay])}
                  className={fieldClasses(errors[ids.monthDay], "w-24")}
                />
                <FieldError id={ids.monthDay} error={errors[ids.monthDay]} />
              </div>
            ) : null}
          </div>
          {freq === "weekly" ? (
            <fieldset
              id={ids.days}
              tabIndex={-1}
              aria-invalid={errors[ids.days] ? true : undefined}
              aria-describedby={describedBy(ids.days, undefined, errors[ids.days])}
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
                      defaultChecked={initial?.weekdays.includes(d)}
                      aria-label={`${r.dayShort[d]} (${name})`}
                      className="sr-only"
                    />
                    <span aria-hidden="true">{r.dayShort[d]}</span>
                  </label>
                ))}
              </div>
              <FieldError id={ids.days} error={errors[ids.days]} />
            </fieldset>
          ) : null}
          <TimeChips
            id={ids.times}
            name="repeat_times"
            initial={initial?.times}
            error={errors[ids.times]}
          />
          {/* 17ז: set in "new habit"; kept as they are when the series is edited here */}
          {initial?.perDay ? (
            <input type="hidden" name="repeat_per_day" value={initial.perDay} />
          ) : null}
          {initial?.perWeek && freq === "daily" ? (
            <input type="hidden" name="repeat_per_week" value={initial.perWeek} />
          ) : null}
          {habit ? (
            <input type="hidden" name="repeat_habit" value="1" />
          ) : (
            <div>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  name="repeat_habit"
                  value="1"
                  defaultChecked={initial?.habit}
                  aria-describedby={`repeat-habit-${suffix}-hint`}
                  className="accent-brand-700 size-5"
                />
                {he.habits.flag}
              </label>
              <p id={`repeat-habit-${suffix}-hint`} className="text-muted text-sm">
                {he.habits.flagHint}
              </p>
            </div>
          )}
          <div className="space-y-1">
            <label htmlFor={ids.until} className="block text-sm font-medium">
              {r.until}
            </label>
            <input
              id={ids.until}
              type="date"
              name="repeat_until"
              defaultValue={initial?.until ?? ""}
              aria-invalid={errors[ids.until] ? true : undefined}
              aria-describedby={describedBy(ids.until, `${ids.until}-hint`, errors[ids.until])}
              className={fieldClasses(errors[ids.until], "w-auto")}
            />
            <p id={`${ids.until}-hint`} className="text-muted text-sm">
              {r.untilHint}
            </p>
            <FieldError id={ids.until} error={errors[ids.until]} />
          </div>
          <div>
            <label className="flex min-h-11 items-center gap-2">
              <input
                type="checkbox"
                name="repeat_each"
                value="1"
                defaultChecked={initial?.each}
                aria-describedby={`repeat-each-${suffix}-hint`}
                className="accent-brand-700 size-5"
              />
              {r.each}
            </label>
            <p id={`repeat-each-${suffix}-hint`} className="text-muted text-sm">
              {r.eachHint}
            </p>
          </div>
          {editingSeries ? (
            <div>
              <label className="flex min-h-11 items-center gap-2">
                <input
                  type="checkbox"
                  name="repeat_paused"
                  value="1"
                  defaultChecked={initial?.paused}
                  aria-describedby={`repeat-paused-${suffix}-hint`}
                  className="accent-brand-700 size-5"
                />
                {r.paused}
              </label>
              <p id={`repeat-paused-${suffix}-hint`} className="text-muted text-sm">
                {r.pausedHint}
              </p>
            </div>
          ) : null}
          {!editingSeries ? <p className="text-muted text-sm">{r.startsToday}</p> : null}
        </>
      ) : null}
    </fieldset>
  );
}
