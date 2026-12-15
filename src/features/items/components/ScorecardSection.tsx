"use client";

import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { Button, cn, FormErrors, ProgressBar, SubmitButton, useFormAction } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { saveScorecard } from "../actions";
import { MAX_TOTAL, SCORE_KEYS, scorecard, type ScoreKey } from "../scorecard";

const POINTS = [1, 2, 3, 4, 5] as const;

/** 7 questions scored 1–5, a total out of 35, and strengths / weaknesses. */
export function ScorecardSection({ item, canEdit }: { item: ItemRow; canEdit: boolean }) {
  const s = he.scorecard;
  const card = scorecard(item);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(card.values);
  const { state, pending, onSubmit, ref } = useFormAction(saveScorecard.bind(null, item.id));

  if (editing) {
    return (
      <form ref={ref} onSubmit={onSubmit} noValidate className="space-y-5">
        <FormErrors result={state} />
        <p className="text-muted">
          {s.intro} {s.scaleLow}, {s.scaleHigh}.
        </p>
        {SCORE_KEYS.map((key) => (
          <fieldset key={key} className="space-y-2">
            <legend className="font-medium">{s.questions[key].label}</legend>
            <p className="text-muted text-sm">{s.questions[key].hint}</p>
            <div className="flex flex-wrap items-center gap-2">
              {POINTS.map((n) => (
                <label
                  key={n}
                  className={cn(
                    "border-line flex size-11 cursor-pointer items-center justify-center rounded-xl border bg-white text-base font-semibold has-[:focus-visible]:ring-2",
                    values[key] === n && "bg-brand-700 border-brand-700 text-white",
                  )}
                >
                  <input
                    type="radio"
                    name={key}
                    value={n}
                    checked={values[key] === n}
                    onChange={() => setValues((v) => ({ ...v, [key]: n }))}
                    className="sr-only"
                    aria-label={s.valueLabel(s.questions[key].label, n)}
                  />
                  {n}
                </label>
              ))}
              {values[key] !== null ? (
                <Button
                  variant="ghost"
                  className="text-muted text-sm"
                  onClick={() => setValues((v) => ({ ...v, [key]: null }))}
                >
                  {s.clear}
                </Button>
              ) : null}
            </div>
          </fieldset>
        ))}
        <div className="flex flex-wrap gap-2">
          <SubmitButton pending={pending}>{he.common.save}</SubmitButton>
          <Button
            variant="secondary"
            onClick={() => {
              setValues(card.values);
              setEditing(false);
            }}
          >
            {he.common.cancel}
          </Button>
        </div>
      </form>
    );
  }

  if (!card.answered) {
    return (
      <div className="space-y-3">
        <p className="text-muted">{s.empty}</p>
        <p className="text-muted text-sm">{s.intro}</p>
        {canEdit ? (
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {s.fill}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {card.total !== null ? (
        <div>
          <p className="text-muted text-sm">{s.totalLabel}</p>
          <p className="text-brand-700 text-3xl font-bold" data-testid="score-total">
            {s.total(card.total)}
          </p>
          <ProgressBar
            value={(card.total / MAX_TOTAL) * 100}
            label={s.totalLabel}
            className="mt-2"
          />
        </div>
      ) : (
        <p className="text-muted">{s.partial(card.answered)}</p>
      )}
      <ul className="space-y-2" aria-label={s.section}>
        {SCORE_KEYS.map((key: ScoreKey) => (
          <li key={key} className="flex items-center gap-3">
            <span className="w-36 shrink-0 text-sm">{s.questions[key].label}</span>
            <ScoreDots value={card.values[key]} label={s.questions[key].label} />
          </li>
        ))}
      </ul>
      {canEdit ? (
        <Button variant="secondary" onClick={() => setEditing(true)}>
          {s.edit}
        </Button>
      ) : null}
    </div>
  );
}

/** Five dots, filled up to the score. */
export function ScoreDots({ value, label }: { value: number | null; label: string }) {
  const s = he.scorecard;
  if (value === null) return <span className="text-muted text-sm">{s.none}</span>;
  return (
    <span className="flex gap-1" role="img" aria-label={s.valueLabel(label, value)}>
      {POINTS.map((n) => (
        <span
          key={n}
          className={cn(
            "size-3 rounded-full",
            n <= value ? (value <= 2 ? "bg-red-500" : "bg-brand-600") : "bg-slate-200",
          )}
        />
      ))}
    </span>
  );
}
