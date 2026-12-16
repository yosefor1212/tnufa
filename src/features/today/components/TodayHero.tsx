import { formatLongDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Explain, ProgressRing, ScreenTourButton } from "@/components/ui";
import type { TodayData } from "../types";
import { progressSentence } from "../day-view";
import { TILE } from "../tile";

/**
 * Greeting, date and streak; the dark progress card with the lime ring (9e). On mobile (17ו) one
 * compact line: greeting and a small ring, so "הבא בתור" and the list come right after.
 */
export function TodayHero({ data, actions }: { data: TodayData; actions: React.ReactNode }) {
  const d = he.today.design;
  const done = data.done.length;
  const total = data.open.length + done;
  return (
    <header className="mb-4 space-y-3 md:mb-6 md:space-y-4">
      <div
        className="flex flex-wrap items-center justify-between gap-3 md:items-end"
        data-tour="today-hero"
      >
        <div className="min-w-0 flex-1">
          <h1 className="text-ink text-xl font-bold md:text-2xl">
            {d.hello(data.greeting, data.userName.split(" ")[0] ?? "")}
          </h1>
          <p className="text-muted mt-0.5 text-sm md:mt-1 md:text-base">
            {formatLongDate(data.today)}
            {data.streak > 0 ? (
              <span className="text-ink font-semibold md:hidden">
                {" · "}
                <span aria-hidden="true">🔥 </span>
                {d.streak(data.streak)}
              </span>
            ) : null}
          </p>
        </div>
        {total ? (
          <p className="flex items-center gap-2 md:hidden print:hidden">
            <ProgressRing
              value={done / total}
              size={48}
              stroke={5}
              trackClass="stroke-white/25"
              barClass="stroke-brand-700"
            >
              <span className="text-ink text-xs font-bold">
                <bdi dir="ltr">
                  {done}/{total}
                </bdi>
              </span>
            </ProgressRing>
            <span className="sr-only">{d.ring(done, total)}</span>
          </p>
        ) : null}
        {data.streak > 0 ? (
          <div className="hidden items-center md:flex">
            <p className="bg-wash text-ink rounded-full px-3 py-1 text-sm font-semibold">
              <span aria-hidden="true">🔥 </span>
              {d.streak(data.streak)}
            </p>
            <Explain term="streak" />
          </div>
        ) : null}
      </div>
      <section
        aria-label={he.today.title}
        className="tnufa-hero bg-brand-900 hidden items-center gap-4 rounded-3xl p-5 text-white md:flex print:hidden"
      >
        <ProgressRing value={total ? done / total : 0}>
          <span className="text-lg font-bold">
            <bdi dir="ltr">
              {done}/{total}
            </bdi>
          </span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="font-semibold text-white">{d.ring(done, total)}</p>
          <p className="mt-1 text-white">{progressSentence(done, total)}</p>
        </div>
      </section>
      <div className="flex flex-wrap gap-2 print:hidden" data-tour="today-actions">
        <ScreenTourButton className={TILE} />
        {actions}
      </div>
    </header>
  );
}
