"use client";

import { addDays, formatShortDate, weekdayOf } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { hasParsedFields, type ParsedText } from "@/lib/planning";

const DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

/**
 * What the quick add understood from free text (12א), updated as the user types.
 * A polite live region, so a screen reader hears it without losing the field.
 */
export function FreeTextPreview({
  parsed,
  today,
  itemName,
}: {
  parsed: ParsedText;
  today: string;
  itemName: string | null;
}) {
  const q = he.quickAdd;
  const p = he.planning;
  const day = (d: string) =>
    d === today
      ? p.when.today
      : d === addDays(today, 1)
        ? p.when.tomorrow
        : `יום ${DAYS[weekdayOf(d)]} ${formatShortDate(d)}`;
  const rows: [string, React.ReactNode][] = [];
  if (hasParsedFields(parsed)) {
    rows.push([q.parsed.title, parsed.title]);
    if (itemName) rows.push([q.parsed.item, itemName]);
    if (parsed.scheduled_on)
      rows.push([q.parsed.day, <bdi key="d">{day(parsed.scheduled_on)}</bdi>]);
    if (parsed.scheduled_at) {
      rows.push([
        q.parsed.time,
        <bdi key="t" dir="ltr">
          {parsed.scheduled_at}
        </bdi>,
      ]);
    }
    if (parsed.urgency) {
      rows.push([
        q.parsed.urgency,
        `${p.urgency.symbol[parsed.urgency]} ${p.urgency[parsed.urgency]}`,
      ]);
    }
    if (parsed.duration_min)
      rows.push([q.parsed.duration, p.duration.minutes(parsed.duration_min)]);
    if (parsed.kind) rows.push([q.parsed.kind, p.kind[parsed.kind]]);
  }
  return (
    <div id="quick-title-hint" aria-live="polite" className="text-sm">
      {rows.length ? (
        <div className="bg-surface rounded-2xl p-3">
          <p className="mb-1 font-semibold">{q.recognized}:</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted">{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : parsed.title ? (
        <p className="text-muted">{q.nothingRecognized}</p>
      ) : null}
    </div>
  );
}
