"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, Dialog, FormMessage, ProgressBar, cn } from "@/components/ui";
import { saveScorecard } from "../actions";
import { ANSWER_VALUES, SCORE_KEYS, answerIndex, type ScoreKey } from "../scorecard";
import { BASIS_KINDS, NOTE_MAX, basisOf, type ScoreBasis } from "../score-basis";

type Values = Record<ScoreKey, number | null>;

/**
 * 17ז: "בדיקת כדאיות" as a wizard: one question per screen ("2 מתוך 7"), four answers in words,
 * "חזרה" and "לא יודע/ת, דלג". Picking an answer moves on; after the last one it saves (the same
 * 1–5 columns as the old scorecard) and closes, and the result shows in the item page.
 */
export function FeasibilityWizard({
  itemId,
  itemName,
  initial,
  initialBasis,
  open,
  onClose,
}: {
  itemId: string;
  itemName: string;
  initial: Values;
  initialBasis: ScoreBasis;
  open: boolean;
  onClose: () => void;
}) {
  const s = he.scorecard;
  const b = he.stage3.basis;
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>(initial);
  const [basis, setBasis] = useState<ScoreBasis>(initialBasis);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const key = SCORE_KEYS[step];
  const q = s.questions[key];
  const chosen = answerIndex(values[key]);
  const current = basisOf(basis, key);

  const save = (next: Values) =>
    startTransition(async () => {
      const fd = new FormData();
      for (const k of SCORE_KEYS) fd.set(k, next[k] === null ? "" : String(next[k]));
      for (const k of SCORE_KEYS) {
        fd.set(`basis_${k}`, basisOf(basis, k).basis);
        fd.set(`note_${k}`, basisOf(basis, k).note);
      }
      const result = await saveScorecard(itemId, undefined, fd);
      if (result?.error) {
        setError(result.error);
        return;
      }
      setStep(0);
      onClose();
    });

  const answer = (value: number | null) => {
    const next = { ...values, [key]: value };
    setValues(next);
    setError(undefined);
    if (step < SCORE_KEYS.length - 1) setStep(step + 1);
    else save(next);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={`${s.section}: ${itemName}`}
      closeLabel={he.common.close}
    >
      <div className="space-y-4" aria-busy={pending}>
        <div>
          <p className="text-muted text-sm" aria-live="polite">
            {s.step(step + 1, SCORE_KEYS.length)}
          </p>
          <ProgressBar
            value={((step + 1) / SCORE_KEYS.length) * 100}
            label={s.step(step + 1, SCORE_KEYS.length)}
            className="mt-1"
          />
        </div>
        <fieldset className="space-y-2" key={key}>
          <legend className="text-lg font-semibold">
            <span className="text-muted block text-sm font-normal">{q.label}</span>
            {q.question}
          </legend>
          <p className="text-muted text-sm">
            {b.why} {b.why_[key]}
          </p>
          <div className="border-line space-y-2 rounded-2xl border p-3">
            <p className="text-sm font-medium" id={`basis-${key}`}>
              {b.legend}
            </p>
            <div role="group" aria-labelledby={`basis-${key}`} className="flex flex-wrap gap-2">
              {BASIS_KINDS.map((kind) => {
                const on = current.basis === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={on}
                    disabled={pending}
                    onClick={() =>
                      setBasis((prev) => ({
                        ...prev,
                        [key]: { ...basisOf(prev, key), basis: kind },
                      }))
                    }
                    className={cn(
                      "focus-visible:outline-brand-700 min-h-11 rounded-full border-2 px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
                      on ? "border-brand-700 bg-wash" : "border-line hover:bg-surface bg-white",
                    )}
                  >
                    {on ? <span aria-hidden="true">✓ </span> : null}
                    {b[kind]}
                  </button>
                );
              })}
            </div>
            <p className="text-muted text-xs">{b[`${current.basis}Hint`]}</p>
            <label className="block text-sm">
              {b.noteLabel}
              <textarea
                rows={2}
                maxLength={NOTE_MAX}
                value={current.note}
                placeholder={b.notePlaceholder}
                disabled={pending}
                onChange={(e) => {
                  const note = e.currentTarget.value;
                  setBasis((prev) => ({ ...prev, [key]: { ...basisOf(prev, key), note } }));
                }}
                className="border-line focus-visible:outline-brand-700 mt-1 block w-full rounded-xl border bg-white p-2 text-base focus-visible:outline-2"
              />
            </label>
          </div>
          <div role="group" aria-label={s.barsLabel} className="grid gap-2">
            {q.answers.map((text, i) => (
              <button
                key={text}
                type="button"
                aria-pressed={chosen === i}
                disabled={pending}
                onClick={() => answer(ANSWER_VALUES[i])}
                className={cn(
                  "focus-visible:outline-brand-700 flex min-h-12 w-full items-center rounded-2xl border-2 px-4 text-start text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2",
                  chosen === i
                    ? "border-brand-700 bg-wash"
                    : "border-line hover:bg-surface bg-white",
                )}
              >
                {chosen === i ? (
                  <span aria-hidden="true" className="text-ink me-2 font-bold">
                    ✓
                  </span>
                ) : null}
                {text}
              </button>
            ))}
          </div>
        </fieldset>
        <FormMessage message={error} />
        <div className="flex flex-wrap justify-between gap-2">
          <Button
            variant="secondary"
            disabled={step === 0 || pending}
            onClick={() => setStep(step - 1)}
          >
            {s.back}
          </Button>
          <Button variant="ghost" disabled={pending} onClick={() => answer(null)}>
            {pending ? s.saving : s.skip}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
