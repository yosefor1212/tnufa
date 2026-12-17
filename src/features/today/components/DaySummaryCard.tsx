import { he } from "@/lib/i18n/he";
import { durationText } from "@/lib/i18n/plural";
import type { DaySummary } from "../day-view";

/** The daily summary (stage 2 part 4): what is left, for how long, in how many items, and the top item. */
export function DaySummaryCard({ summary }: { summary: DaySummary }) {
  const m = he.stage2.today;
  const parts = [
    m.summaryRemaining(summary.remaining),
    summary.minutes ? m.summaryMinutes(durationText(summary.minutes)) : null,
    summary.items ? m.summaryItems(summary.items) : null,
    summary.overdue ? m.summaryOverdue(summary.overdue) : null,
    summary.done ? m.summaryDone(summary.done) : null,
  ].filter(Boolean);
  return (
    <section
      aria-label={m.summaryTitle}
      data-tour="today-summary"
      className="border-line mb-4 rounded-3xl border bg-white px-4 py-3"
    >
      <h2 className="text-sm font-semibold">{m.summaryTitle}</h2>
      <p className="text-muted text-sm">{parts.join(" · ")}</p>
      {summary.topItem ? <p className="text-ink text-sm">{m.summaryTop(summary.topItem)}</p> : null}
    </section>
  );
}
