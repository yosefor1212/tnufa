import Link from "next/link";
import { formatShortDate, formatWeekday, shiftPeriod } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { durationText } from "@/lib/i18n/plural";
import { PageHeader, buttonClasses, cn } from "@/components/ui";
import type { PlannerData } from "../queries";
import type { PlanTask } from "../logic";
import { PlaceTask } from "./PlaceTask";

const p = he.stage2.planner;

const href = (period: string, date: string) => `/planner?period=${period}&date=${date}`;

function TaskLine({ t }: { t: PlanTask }) {
  return (
    <li className="py-1">
      <Link
        href={`/items/${t.itemId}`}
        className="hover:bg-surface flex min-h-11 flex-col justify-center rounded-xl px-2"
      >
        <span className="break-words">{t.title}</span>
        <span className="text-muted text-sm break-words">
          {t.itemName}
          {t.durationMin ? ` · ${durationText(t.durationMin)}` : ""}
        </span>
      </Link>
    </li>
  );
}

/** Stage 2 part 5: the week or month laid out by day, and the tasks that still have no day. */
export function PlannerView({ data }: { data: PlannerData }) {
  const { plan, period, anchor, start, end, today, weekStart } = data;
  const prev = shiftPeriod(period, anchor, -1, weekStart);
  const next = shiftPeriod(period, anchor, 1, weekStart);
  const defaultDay = today >= start && today <= end ? today : start;

  return (
    <>
      <PageHeader title={p.title} subtitle={p.subtitle} />
      <div className="space-y-6">
        <div data-tour="planner-period" className="flex flex-wrap items-center gap-2">
          <nav aria-label={p.periodLabel} className="flex gap-2">
            {(["week", "month"] as const).map((x) => (
              <Link
                key={x}
                href={href(x, anchor)}
                aria-current={period === x ? "true" : undefined}
                className={cn(
                  buttonClasses("secondary"),
                  period === x && "border-ink border-2 font-semibold",
                )}
              >
                {p[x]}
              </Link>
            ))}
          </nav>
          <Link href={href(period, prev)} className={buttonClasses("secondary")}>
            {p.previous}
          </Link>
          <Link href={href(period, next)} className={buttonClasses("secondary")}>
            {p.next}
          </Link>
          <p className="text-muted">
            <bdi dir="ltr">
              {formatShortDate(start)}–{formatShortDate(end)}
            </bdi>
            {" · "}
            {p.summary(plan.totalPlanned, plan.totalMinutes ? durationText(plan.totalMinutes) : "")}
          </p>
        </div>

        <ul data-tour="planner-days" aria-label={p.daysLabel} className="grid gap-3 md:grid-cols-2">
          {plan.days.map((d) => (
            <li
              key={d.date}
              className={cn(
                "border-line rounded-3xl border bg-white p-4",
                d.date === today && "border-ink border-2",
              )}
            >
              <h2 className="text-base font-semibold">
                {formatWeekday(d.date)} <bdi dir="ltr">{formatShortDate(d.date)}</bdi>
                {d.date === today ? (
                  <span className="text-muted ms-2 text-sm">{p.today}</span>
                ) : null}
                {d.minutes ? (
                  <span className="text-muted ms-2 text-sm font-normal">
                    {p.minutes(durationText(d.minutes))}
                  </span>
                ) : null}
              </h2>
              {d.planned.length || d.due.length ? (
                <>
                  {d.planned.length ? (
                    <ul aria-label={`${p.plannedLabel} ${formatShortDate(d.date)}`}>
                      {d.planned.map((t) => (
                        <TaskLine key={t.id} t={t} />
                      ))}
                    </ul>
                  ) : null}
                  {d.due.length ? (
                    <>
                      <p className="text-muted mt-2 text-sm">{p.dueLabel}</p>
                      <ul>
                        {d.due.map((t) => (
                          <TaskLine key={t.id} t={t} />
                        ))}
                      </ul>
                    </>
                  ) : null}
                </>
              ) : (
                <p className="text-muted text-sm">{p.free}</p>
              )}
            </li>
          ))}
        </ul>

        <section aria-labelledby="planner-unplanned">
          <h2 id="planner-unplanned" className="text-lg font-semibold">
            {p.unplannedTitle}
          </h2>
          <p className="text-muted mb-2 text-sm">{p.unplannedHint}</p>
          {plan.unplanned.length ? (
            <ul className="divide-line divide-y">
              {plan.unplanned.map((t) => (
                <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0 break-words">
                    {t.title}
                    <span className="text-muted block text-sm">{t.itemName}</span>
                  </span>
                  <PlaceTask
                    taskId={t.id}
                    title={t.title}
                    min={start}
                    max={end}
                    defaultDate={defaultDay}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">{p.unplannedNone}</p>
          )}
        </section>
      </div>
    </>
  );
}
