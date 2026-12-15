import { formatShortDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { mapLevel, type MapCell } from "@/lib/planning";

const LEVEL = [
  "bg-surface border-line border",
  "bg-brand-100 border border-brand-600/40",
  "bg-brand-600",
  "bg-brand-900",
];

/**
 * The last year as weeks (columns, right to left in Hebrew) of 7 days. A picture for the eye; the
 * same facts are in its label and in the numbers next to it, so color never carries them alone.
 */
export function YearMap({
  title,
  weeks,
  days,
}: {
  title: string;
  weeks: MapCell[][];
  days: number;
}) {
  const h = he.habits;
  const total = weeks.flat().filter((c) => !c.future).length;
  return (
    <div>
      <div
        className="overflow-x-auto pb-1"
        tabIndex={0}
        role="region"
        aria-label={h.mapScroll(title)}
      >
        <div
          role="img"
          aria-label={h.mapLabel(title, days, total)}
          className="grid w-max grid-flow-col grid-rows-7 gap-[3px]"
        >
          {weeks.flat().map((c) => (
            <span
              key={c.date}
              title={c.future ? undefined : `${formatShortDate(c.date)}: ${h.times(c.count)}`}
              className={cn("size-2.5 rounded-[2px]", c.future ? "" : LEVEL[mapLevel(c.count)])}
            />
          ))}
        </div>
      </div>
      <p className="text-muted mt-1 flex items-center gap-1 text-xs" aria-hidden="true">
        {h.less}
        {LEVEL.map((l) => (
          <span key={l} className={cn("inline-block size-2.5 rounded-[2px]", l)} />
        ))}
        {h.more}
      </p>
    </div>
  );
}
