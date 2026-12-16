import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import type { FocusPageData } from "../queries";
import { FocusTimer } from "./FocusTimer";

export function FocusView({ data }: { data: FocusPageData }) {
  const f = he.focus;
  return (
    <div className="space-y-5">
      <PageHeader title={f.title} subtitle={f.subtitle} />
      {data.todayMinutes === null ? (
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-amber-900" data-tour="focus-totals">
          {f.notReady}
        </p>
      ) : (
        <p className="font-medium" data-tour="focus-totals">
          {f.today(data.todayMinutes)}
        </p>
      )}
      <div data-tour="focus-picker">
        <Card>
          <FocusTimer items={data.items} defaultItemId={data.defaultItemId} />
        </Card>
      </div>
      {data.todayMinutes === null ? null : (
        <Card>
          <h2 className="text-lg font-semibold">{f.week}</h2>
          {data.week.length ? (
            <ul className="mt-2 space-y-1" aria-label={f.week}>
              {data.week.map((l) => (
                <li key={l.id ?? "none"}>{f.line(l.name ?? f.noItemName, l.minutes)}</li>
              ))}
            </ul>
          ) : (
            <p className="text-muted mt-2">{f.weekEmpty}</p>
          )}
        </Card>
      )}
    </div>
  );
}
