import { he } from "@/lib/i18n/he";
import { Card } from "@/components/ui";
import type { ChartBar } from "../chart";

/**
 * Bars of completed tasks per day (or month), above the report's numbers (17ג). The picture is
 * hidden from screen readers; a one-line summary says the same, and a table is one click away.
 * Each bar's number is written above it: the height is never the only way to read it.
 */
export function ReportChart({ bars, year }: { bars: ChartBar[]; year: boolean }) {
  const c = he.reports.chart;
  const max = Math.max(1, ...bars.map((b) => b.count));
  const total = bars.reduce((s, b) => s + b.count, 0);
  const best = bars.reduce<ChartBar | null>((a, b) => (b.count > (a?.count ?? 0) ? b : a), null);
  const dense = bars.length > 12;
  return (
    <Card>
      <h3 className="mb-1 text-lg font-semibold">{year ? c.titleYear : c.title}</h3>
      <p className="text-muted mb-3 text-sm" data-testid="chart-summary">
        {c.summary(total, best ? `${best.label} (${best.count})` : null)}
      </p>
      <div aria-hidden="true" className="flex h-36 items-end gap-0.5 sm:gap-1">
        {bars.map((b) => (
          <div key={b.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            {b.count && !dense ? (
              <span className="text-ink text-xs font-semibold">{b.count}</span>
            ) : null}
            <div
              className={
                b.count ? "bg-report-600 w-full max-w-8 rounded-t" : "bg-line h-0.5 w-full max-w-8"
              }
              style={b.count ? { height: `${Math.max(6, (b.count / max) * 100)}%` } : undefined}
            />
            <span className="text-muted mt-1 truncate text-[0.65rem] leading-none sm:text-xs">
              {dense && Number(b.short) % 5 !== 1 ? " " : b.short}
            </span>
          </div>
        ))}
      </div>
      <details className="mt-3">
        <summary className="text-brand-700 inline-flex min-h-11 cursor-pointer items-center font-medium">
          {c.tableToggle}
        </summary>
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="text-muted text-start">
              <th scope="col" className="py-1 text-start font-medium">
                {c.when}
              </th>
              <th scope="col" className="py-1 text-start font-medium">
                {c.count}
              </th>
            </tr>
          </thead>
          <tbody>
            {bars.map((b) => (
              <tr key={b.key} className="border-line border-t">
                <th scope="row" className="py-1 text-start font-normal">
                  <bdi>{b.label}</bdi>
                </th>
                <td className="py-1">{b.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Card>
  );
}
