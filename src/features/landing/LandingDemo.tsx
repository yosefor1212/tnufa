"use client";

import Link from "next/link";
import { useState } from "react";
import { he } from "@/lib/i18n/he";
import { buttonClasses } from "@/components/ui";
import { ANSWER_VALUES, scorecard, type ScoreKey } from "@/lib/planning/scorecard";

/** The questions of the demo: a short slice of the real feasibility check. */
const DEMO_KEYS = ["need", "payer", "profit", "edge"] as const satisfies readonly ScoreKey[];

const EMPTY = {
  score_need: null,
  score_payer: null,
  score_cost: null,
  score_profit: null,
  score_edge: null,
  score_scale: null,
  score_independence: null,
};

/**
 * "From an idea to a plan" on the home page: answer four of the real questions about a sample
 * idea and see the same score, verdict and next step the app gives (same pure `scorecard`).
 * Nothing is saved or sent: it lives in the page only.
 */
export function LandingDemo() {
  const t = he.landing.demo;
  const q = he.scorecard.questions;
  const [answers, setAnswers] = useState<Partial<Record<ScoreKey, number>>>({});
  const done = DEMO_KEYS.every((k) => answers[k] !== undefined);
  const card = scorecard({
    ...EMPTY,
    ...Object.fromEntries(DEMO_KEYS.map((k) => [`score_${k}`, answers[k] ?? null])),
  });
  const nextKey = card.weakest;

  return (
    <div className="border-line mx-auto max-w-3xl rounded-3xl border bg-white p-5">
      <p className="mb-3">
        <span className="text-muted">{t.ideaLabel}</span>{" "}
        <strong data-testid="demo-idea">{t.idea}</strong>
      </p>
      <div className="space-y-4">
        {DEMO_KEYS.map((key) => (
          <fieldset key={key} className="space-y-1">
            <legend className="font-medium">{q[key].question}</legend>
            <div className="grid gap-1 sm:grid-cols-2">
              {q[key].answers.map((text, i) => {
                const value = ANSWER_VALUES[i];
                return (
                  <label
                    key={text}
                    className="border-line has-[:checked]:border-brand-700 has-[:checked]:bg-surface flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-3 py-1"
                  >
                    <input
                      type="radio"
                      name={`demo-${key}`}
                      checked={answers[key] === value}
                      onChange={() => setAnswers((a) => ({ ...a, [key]: value }))}
                      className="size-4"
                    />
                    <span>{text}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div role="status" aria-live="polite" className="mt-5">
        {done && card.score !== null && card.verdict ? (
          <div className="bg-surface space-y-2 rounded-2xl p-4" data-testid="demo-result">
            <p className="text-lg font-semibold">
              {he.scorecard.totalLabel}: {he.scorecard.score(card.score)}
            </p>
            <p>{he.scorecard.verdict[card.verdict]}</p>
            <p className="font-medium">{t.planTitle}</p>
            <ol className="list-decimal ps-5">
              {nextKey ? <li>{q[nextKey].next}</li> : null}
              {t.planSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <Link href="/signup" className={buttonClasses("primary", "mt-2")}>
              {t.cta}
            </Link>
          </div>
        ) : (
          <p className="text-muted">{t.pending}</p>
        )}
      </div>
    </div>
  );
}
