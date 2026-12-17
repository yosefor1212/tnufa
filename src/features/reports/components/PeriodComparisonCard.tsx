import { he } from "@/lib/i18n/he";
import type { Period } from "@/lib/dates";
import { Card } from "@/components/ui";
import type { Change, PeriodComparison } from "../compare";

const c = he.stage2.reports;

function Line({ label, value, name }: { label: string; value: Change; name: string }) {
  const words =
    value.direction === "up"
      ? c.up(value.delta)
      : value.direction === "down"
        ? c.down(Math.abs(value.delta))
        : c.same;
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-1">
      <span className="font-medium">{label}</span>
      <span>
        <span className="text-ink text-lg font-semibold">{value.current}</span>{" "}
        <span className="text-muted text-sm">
          {words}
          {value.percent !== null && value.direction !== "same" ? (
            <>
              {" "}
              (<bdi dir="ltr">{c.percent(value.percent)}</bdi>)
            </>
          ) : null}
          {" · "}
          {c.was(value.previous, name)}
        </span>
      </span>
    </li>
  );
}

/** This period against the one before it (stage 2 part 5). The words carry the direction, not color. */
export function PeriodComparisonCard({
  comparison,
  period,
  showFocus,
}: {
  comparison: PeriodComparison;
  period: Period;
  showFocus: boolean;
}) {
  const name = c.prevName[period];
  return (
    <Card>
      <h3 className="text-lg font-semibold">{c.compareTitle}</h3>
      <ul aria-label={c.compareTitle} className="divide-line divide-y">
        <Line label={c.done} value={comparison.done} name={name} />
        <Line label={c.late} value={comparison.late} name={name} />
        {showFocus ? <Line label={c.focus} value={comparison.focusMinutes} name={name} /> : null}
      </ul>
    </Card>
  );
}
