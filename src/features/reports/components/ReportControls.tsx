import Link from "next/link";
import { PERIODS, formatMonthYear, formatPeriodDates, shiftPeriod } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { ChevronIcon } from "@/components/ui/icons";
import { reportHref } from "../params";
import type { ReportData, ReportMode } from "../types";
import { ReportItemSelect } from "./ReportItemSelect";

const MODES: ReportMode[] = ["mine", "item"];

function Tabs({
  label,
  options,
}: {
  label: string;
  options: { key: string; text: string; href: string; active: boolean }[];
}) {
  return (
    <nav aria-label={label} className="bg-surface border-line inline-flex rounded-xl border p-1">
      {options.map((o) => (
        <Link
          key={o.key}
          href={o.href}
          replace
          aria-current={o.active ? "page" : undefined}
          className={cn(
            "flex min-h-11 min-w-11 items-center justify-center rounded-lg px-3 text-base",
            o.active ? "text-ink bg-white font-semibold shadow-sm" : "text-muted hover:text-ink",
          )}
        >
          {o.text}
        </Link>
      ))}
    </nav>
  );
}

/** Mode, period, back/forward through periods, and the item filter. */
export function ReportControls({ data }: { data: ReportData }) {
  const { params, weekStart, today, isCurrentPeriod } = data;
  const r = he.reports;
  const dates = formatPeriodDates(params.period, params.date, weekStart);
  // Dates sit in an LTR-isolated span, or RTL reorders "13.12–19.12.2026".
  const title =
    params.period === "month" ? (
      formatMonthYear(params.date)
    ) : (
      <>
        {r.periodPrefix[params.period]} <bdi dir="ltr">{dates}</bdi>
      </>
    );
  const arrow =
    "border-line text-ink hover:bg-surface flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl border bg-white px-2 text-sm font-medium";

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap gap-3 print:hidden">
        <Tabs
          label={r.modeLabel}
          options={MODES.map((m) => ({
            key: m,
            text: r.modes[m],
            href: reportHref(params, { mode: m }),
            active: params.mode === m,
          }))}
        />
        <Tabs
          label={r.periodLabel}
          options={PERIODS.map((p) => ({
            key: p,
            text: r.periods[p],
            href: reportHref(params, { period: p }),
            active: params.period === p,
          }))}
        />
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={reportHref(params, {
            date: shiftPeriod(params.period, params.date, -1, weekStart),
          })}
          replace
          aria-label={r.previous}
          className={cn(arrow, "print:hidden")}
        >
          <ChevronIcon width={20} height={20} className="rotate-180" />
          {r.previousShort}
        </Link>
        <h2 className="min-w-0 flex-1 text-center text-lg font-semibold" aria-live="polite">
          {title}
          {params.period === "month" ? (
            <bdi dir="ltr" className="text-muted block text-sm font-normal">
              {dates}
            </bdi>
          ) : null}
        </h2>
        {isCurrentPeriod ? (
          <span className={cn(arrow, "invisible print:hidden")} aria-hidden="true">
            {r.nextShort}
            <ChevronIcon width={20} height={20} />
          </span>
        ) : (
          <Link
            href={reportHref(params, {
              date: shiftPeriod(params.period, params.date, 1, weekStart),
            })}
            replace
            aria-label={r.next}
            className={cn(arrow, "print:hidden")}
          >
            {r.nextShort}
            <ChevronIcon width={20} height={20} />
          </Link>
        )}
      </div>
      {!isCurrentPeriod ? (
        <p className="text-center">
          <Link
            href={reportHref(params, { date: today })}
            replace
            className="text-brand-700 underline"
          >
            {r.backToNow}
          </Link>
        </p>
      ) : null}

      {data.items.length ? (
        <div className="print:hidden">
          <ReportItemSelect params={params} items={data.items} />
        </div>
      ) : null}
    </div>
  );
}
