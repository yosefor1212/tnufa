import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import { compareByScore, scorecard } from "../scorecard";
import type { ItemListEntry } from "../types";
import { FeasibilityResult } from "./FeasibilityResult";

/**
 * 17ז: "איזה רעיון הכי שווה" (was "דירוג"): result cards side by side (one under the other on a
 * phone), each with its score, sentence and recommended next step; then the ones not checked yet,
 * each with "לבדוק עכשיו".
 */
export function RankingView({ entries }: { entries: ItemListEntry[] }) {
  const r = he.ranking;
  const rows = entries
    .filter((e) => !e.item.is_general) // "כללי" (17ב) is not an idea to check
    .sort((a, b) => compareByScore(a.item, b.item))
    .map((e) => ({ entry: e, card: scorecard(e.item) }));
  const scored = rows.filter((x) => x.card.answered > 0);
  const unscored = rows.filter((x) => x.card.answered === 0);

  return (
    <>
      <PageHeader title={r.title} subtitle={r.subtitle} />
      <div data-tour="ranking-list" className="space-y-6">
        {scored.length ? (
          <ol className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label={r.title}>
            {scored.map(({ entry, card }, index) => (
              <li
                key={entry.item.id}
                className="border-line flex flex-col gap-3 rounded-3xl border bg-white p-4"
              >
                <div className="min-w-0">
                  <p className="text-muted text-sm">{r.rank(index + 1)}</p>
                  <Link
                    href={`/items/${entry.item.id}`}
                    className="inline-flex min-h-11 items-center text-lg font-semibold break-words underline-offset-2 hover:underline"
                  >
                    {entry.item.name}
                  </Link>
                </div>
                <FeasibilityResult card={card} itemId={entry.item.id} canEdit={false} compact />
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
          <section className="mt-8" aria-labelledby="unscored-title">
            <h2 id="unscored-title" className="mb-2 text-lg font-semibold">
              {r.unscored}
            </h2>
            <ul className="space-y-2">
              {unscored.map(({ entry }) => (
                <li
                  key={entry.item.id}
                  className="border-line flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-white px-4 py-2"
                >
                  <Link
                    href={`/items/${entry.item.id}`}
                    className="inline-flex min-h-11 items-center font-medium break-words"
                  >
                    {entry.item.name}
                  </Link>
                  <Link
                    href={`/items/${entry.item.id}?check=1`}
                    aria-label={r.checkNowLabel(entry.item.name)}
                    className={buttonClasses("secondary", "text-sm")}
                  >
                    {r.checkNow}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </>
  );
}
