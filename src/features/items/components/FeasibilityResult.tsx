"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, ProgressBar, cn } from "@/components/ui";
import { addTask } from "@/features/tasks";
import { SCORE_KEYS, percentOf, type Scorecard } from "../scorecard";

const VERDICT_TONE = {
  invest: "bg-brand-50 text-brand-900",
  check: "bg-amber-50 text-amber-950",
  drop: "bg-red-50 text-red-900",
} as const;

/**
 * 17ז: the result of "בדיקת כדאיות": the score out of 100, the decision sentence, a bar per
 * answer (strong ones green, weak ones red, and in words), and the next step for the weakest
 * part, which can be added as a task in one click.
 */
export function FeasibilityResult({
  card,
  itemId,
  canEdit,
  compact = false,
}: {
  card: Scorecard;
  itemId: string;
  canEdit: boolean;
  /** In the ranking: no bars, no "add as task". */
  compact?: boolean;
}) {
  const s = he.scorecard;
  const [added, setAdded] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const next = card.weakest ? s.questions[card.weakest] : null;

  return (
    <div className="space-y-4">
      {card.score !== null && card.verdict ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-brand-700 text-3xl font-bold" data-testid="score-total">
            {s.score(card.score)}
          </p>
          <p className={cn("rounded-full px-3 py-1 font-semibold", VERDICT_TONE[card.verdict])}>
            {s.verdict[card.verdict]}
          </p>
        </div>
      ) : (
        <p className="text-muted">{s.partial(card.answered)}</p>
      )}
      {card.score !== null ? <ProgressBar value={card.score} label={s.totalLabel} /> : null}

      {compact ? null : (
        <ul className="space-y-2" aria-label={s.barsLabel}>
          {SCORE_KEYS.map((key) => {
            const value = card.values[key];
            const weak = value !== null && value <= 2;
            return (
              <li key={key} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:items-center">
                <span className="text-sm font-medium">{s.questions[key].label}</span>
                {value === null ? (
                  <span className="text-muted text-sm">{s.skipped}</span>
                ) : (
                  <span className="flex items-center gap-2">
                    <ProgressBar
                      value={percentOf(value)}
                      label={s.questions[key].label}
                      tone={weak ? "danger" : "brand"}
                      className="flex-1"
                    />
                    <span className={cn("w-16 shrink-0 text-xs", weak && "text-red-800")}>
                      {weak ? s.weaknesses : value >= 4 ? s.strengths : ""}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {next && card.weakest ? (
        <div className="border-brand-100 bg-brand-50 space-y-2 rounded-2xl border p-3">
          <p className="font-semibold">{s.nextTitle}</p>
          <p className="text-sm">{s.nextBecause(next.label)}</p>
          <p className="font-medium">{next.next}</p>
          {canEdit && !compact ? (
            added ? (
              <p role="status" className="text-brand-800 text-sm font-medium">
                ✓ {s.taskAdded}
              </p>
            ) : (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() =>
                  startTransition(async () => {
                    const fd = new FormData();
                    fd.set("title", next.next);
                    const result = await addTask(itemId, undefined, fd);
                    if (result?.error) setError(result.error);
                    else setAdded(true);
                  })
                }
              >
                {s.addTask}
              </Button>
            )
          ) : null}
          <FormMessage message={error} />
        </div>
      ) : null}
    </div>
  );
}
