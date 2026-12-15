import { formatLongDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { ProgressRing } from "@/components/ui";
import type { TodayData } from "../types";
import { progressSentence } from "../day-view";

/** Greeting, date and streak; the dark progress card with the lime ring (9e). */
export function TodayHero({ data, actions }: { data: TodayData; actions: React.ReactNode }) {
  const d = he.today.design;
  const done = data.done.length;
  const total = data.open.length + done;
  return (
    <header className="mb-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-ink text-2xl font-bold">
            {d.hello(data.greeting, data.userName.split(" ")[0] ?? "")}
          </h1>
          <p className="text-muted mt-1">{formatLongDate(data.today)}</p>
        </div>
        {data.streak > 0 ? (
          <p className="bg-brand-100 text-brand-900 rounded-full px-3 py-1 text-sm font-semibold">
            <span aria-hidden="true">🔥 </span>
            {d.streak(data.streak)}
          </p>
        ) : null}
      </div>
      <section
        aria-label={he.today.title}
        className="tnufa-hero bg-brand-900 flex items-center gap-4 rounded-3xl p-5 text-white print:hidden"
      >
        <ProgressRing value={total ? done / total : 0}>
          <span className="text-lg font-bold">
            <bdi dir="ltr">
              {done}/{total}
            </bdi>
          </span>
        </ProgressRing>
        <div className="min-w-0">
          <p className="text-lime font-semibold">{d.ring(done, total)}</p>
          <p className="mt-1 text-white">{progressSentence(done, total)}</p>
        </div>
      </section>
      <div className="flex flex-wrap gap-2 print:hidden">{actions}</div>
    </header>
  );
}
