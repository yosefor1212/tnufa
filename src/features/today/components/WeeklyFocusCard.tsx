import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { Explain } from "@/components/ui";

/** The week's focus items (from the weekly review), as a short strip above the list. */
export function WeeklyFocusCard({ focus }: { focus: { id: string; name: string }[] }) {
  if (!focus.length) return null;
  return (
    <section
      aria-labelledby="weekly-focus-title"
      className="border-brand-100 bg-brand-50 mb-4 rounded-2xl border px-4 py-3 print:hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center">
          <h2 id="weekly-focus-title" className="font-semibold">
            {he.review.todayFocus}
          </h2>
          <Explain term="top3" />
        </div>
        <Link href="/review" className="text-brand-700 inline-flex min-h-11 items-center text-sm">
          {he.review.todayFocusEdit}
        </Link>
      </div>
      <ol className="mt-1 flex flex-wrap gap-2" aria-label={he.review.todayFocus}>
        {focus.map((f) => (
          <li key={f.id}>
            <Link
              href={`/items/${f.id}`}
              className="border-brand-100 text-ink inline-flex min-h-11 items-center rounded-xl border bg-white px-3"
            >
              {f.name}
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
