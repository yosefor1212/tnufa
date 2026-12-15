import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, ProgressBar, buttonClasses } from "@/components/ui";
import { MAX_TOTAL, compareByScore, scorecard, type ScoreKey } from "../scorecard";
import type { ItemListEntry } from "../types";
import { ScoreDots } from "./ScorecardSection";

const label = (k: ScoreKey) => he.scorecard.questions[k].label;

/** Items by total score, each with its strong and weak points. */
export function RankingView({ entries }: { entries: ItemListEntry[] }) {
  const r = he.ranking;
  const s = he.scorecard;
  const rows = entries
    .filter((e) => !e.item.is_general) // "כללי" (17ב) is not an idea to score
    .sort((a, b) => compareByScore(a.item, b.item))
    .map((e) => ({ entry: e, card: scorecard(e.item) }));
  const scored = rows.filter((x) => x.card.answered > 0);
  const unscored = rows.filter((x) => x.card.answered === 0);

  return (
    <>
      <PageHeader title={r.title} subtitle={r.subtitle} />
      {scored.length ? (
        <ol className="space-y-3" aria-label={r.title}>
          {scored.map(({ entry, card }, index) => (
            <li key={entry.item.id} className="border-line rounded-2xl border bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-muted text-sm">{r.rank(index + 1)}</p>
                  <Link
                    href={`/items/${entry.item.id}`}
                    className="text-lg font-semibold break-words underline-offset-2 hover:underline"
                  >
                    {entry.item.name}
                  </Link>
                </div>
                <p className="text-brand-700 shrink-0 text-xl font-bold tabular-nums">
                  {card.total !== null ? s.total(card.total) : r.partial(card.answered)}
                </p>
              </div>
              {card.total !== null ? (
                <ProgressBar
                  value={(card.total / MAX_TOTAL) * 100}
                  label={s.totalLabel}
                  className="mt-2"
                />
              ) : null}
              <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-brand-800 inline font-medium">{s.strengths}: </dt>
                  <dd className="inline">
                    {card.strengths.length ? card.strengths.map(label).join(", ") : s.none}
                  </dd>
                </div>
                <div>
                  <dt className="inline font-medium text-red-800">{s.weaknesses}: </dt>
                  <dd className="inline">
                    {card.weaknesses.length ? card.weaknesses.map(label).join(", ") : s.none}
                  </dd>
                </div>
              </dl>
              <details className="mt-2 text-sm">
                <summary className="text-muted cursor-pointer">{s.section}</summary>
                <ul className="mt-2 space-y-1">
                  {(Object.keys(card.values) as ScoreKey[]).map((k) => (
                    <li key={k} className="flex items-center gap-3">
                      <span className="w-36 shrink-0">{label(k)}</span>
                      <ScoreDots value={card.values[k]} label={label(k)} />
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState
          title={r.emptyTitle}
          body={r.emptyBody}
          action={
            <Link href="/items" className={buttonClasses("primary")}>
              {he.items.emptyGoToItems}
            </Link>
          }
        />
      )}

      {unscored.length ? (
        <section className="mt-8">
          <h2 className="mb-2 text-lg font-semibold">{r.unscored}</h2>
          <ul className="flex flex-wrap gap-2">
            {unscored.map(({ entry }) => (
              <li key={entry.item.id}>
                <Link
                  href={`/items/${entry.item.id}`}
                  className="border-line inline-flex min-h-11 items-center rounded-xl border bg-white px-3"
                >
                  {entry.item.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
