import Link from "next/link";
import { formatDate, formatLongDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader, buttonClasses } from "@/components/ui";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import type { TodayData } from "../types";
import { AddToTodayPicker } from "./AddToTodayPicker";
import { TodayAlerts } from "./TodayAlerts";
import { PrintExportBar } from "@/features/export";
import { OverdueTasks } from "./OverdueTasks";
import { TodayTaskRow } from "./TodayTaskRow";
import { WeeklyFocusCard } from "./WeeklyFocusCard";
import { TipCard } from "./TipCard";
import { pickTip } from "../logic";

export function TodayView({
  data,
  focus = [],
}: {
  data: TodayData;
  /** This week's focus items (chosen in the weekly review). */
  focus?: { id: string; name: string }[];
}) {
  const { open, done, picker, today } = data;
  const nothingSelected = !open.length && !done.length;
  const tip = pickTip({ ...data.tips, hasFocus: focus.length > 0 });
  const addButton = picker.length ? (
    <AddToTodayPicker tasks={picker} userId={data.currentUserId} />
  ) : null;

  return (
    <>
      <LiveRefresh channel="today" watch={[{ table: "tasks" }]} />
      <PageHeader
        title={he.today.title}
        subtitle={formatLongDate(today)}
        actions={nothingSelected ? null : <div className="print:hidden">{addButton}</div>}
      />
      <WeeklyFocusCard focus={focus} />
      <TodayAlerts alerts={data.alerts} />
      {tip ? <TipCard tip={tip} /> : null}
      <OverdueTasks tasks={data.overdue} />
      {nothingSelected ? null : (
        <div className="mb-4">
          <PrintExportBar csvHref="/export/today" printedOn={formatDate(today)} />
        </div>
      )}

      {nothingSelected ? (
        <EmptyState
          title={he.today.emptyTitle}
          body={picker.length ? he.today.emptyBody : he.today.emptyNoTasksBody}
          action={
            addButton ?? (
              <Link href="/items" className={buttonClasses("primary")}>
                {he.today.toItems}
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-6">
          <section className="border-line rounded-2xl border bg-white px-3 py-2">
            <h2 className="sr-only">{he.today.openSection}</h2>
            {open.length ? (
              <ul aria-label={he.today.openSection}>
                {open.map((e) => (
                  <TodayTaskRow key={`${e.task.id}-${e.task.status}`} entry={e} today={today} />
                ))}
              </ul>
            ) : (
              <div className="px-2 py-6 text-center" role="status">
                <p className="font-semibold">{he.today.allDoneTitle}</p>
                <p className="text-muted mt-1">{he.today.allDoneBody}</p>
              </div>
            )}
          </section>

          {done.length ? (
            <section>
              <h2 className="text-muted mb-2 text-sm font-semibold">{he.today.doneSection}</h2>
              <ul
                aria-label={he.today.doneSection}
                className="border-line rounded-2xl border bg-white px-3 py-2"
              >
                {done.map((e) => (
                  <TodayTaskRow key={`${e.task.id}-${e.task.status}`} entry={e} today={today} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
