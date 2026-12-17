import Link from "next/link";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { urgencyRank } from "@/lib/planning";
import { EmptyState, buttonClasses, cn } from "@/components/ui";
import { CalendarIcon, ChevronIcon } from "@/components/ui/icons";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { InstallBanner } from "@/features/pwa";
import type { TodayData } from "../types";
import { isMineOrUnassigned, pickTip } from "../logic";
import { daySummary, groupByDayPart } from "../day-view";
import { DaySummaryCard } from "./DaySummaryCard";
import { TILE } from "../tile";
import { nextUp } from "../next-up";
import { NextUpCard } from "./NextUpCard";
import { Confetti } from "./Confetti";
import { AddToTodayPicker } from "./AddToTodayPicker";
import { OverdueTasks } from "./OverdueTasks";
import { TipCard } from "./TipCard";
import { TodayAlerts } from "./TodayAlerts";
import { TodayHero } from "./TodayHero";
import { TodaySuggestions } from "./TodaySuggestions";
import { TodayMoreMenu } from "./TodayMoreMenu";
import { TodayTaskRow } from "./TodayTaskRow";
import { SwipeHint } from "./SwipeHint";
import { WeeklyFocusCard } from "./WeeklyFocusCard";

/** The Today screen (9e design): greeting and progress, then the tasks by part of the day. */
export function TodayView({
  data,
  focus = [],
  planned = null,
  habits = null,
  manual = false,
}: {
  /** Stage 2 part 4: ?order=manual shows the move buttons. */
  manual?: boolean;
  /** 17ז: today's habits (TodayHabits), from the habits feature. */
  habits?: ReactNode;
  data: TodayData;
  /** How many tasks "plan my day" just scheduled (from ?planned=). */
  planned?: number | null;
  /** This week's focus items (chosen in the weekly review). */
  focus?: { id: string; name: string }[];
}) {
  const { open, done, picker, today } = data;
  const d = he.today.design;
  const nothingSelected = !open.length && !done.length;
  const tip = pickTip({ ...data.tips, hasFocus: focus.length > 0 });
  const next = nextUp(open, data.nowMinutes, today);
  const addButton = picker.length ? (
    <AddToTodayPicker tasks={picker} userId={data.currentUserId} />
  ) : null;
  const planButton =
    open.length || picker.length ? (
      <Link href="/today/plan" className={buttonClasses("secondary", TILE)}>
        <CalendarIcon className="size-5 sm:hidden" aria-hidden="true" />
        {he.planning.planner.open}
      </Link>
    ) : null;
  const suggestions = picker
    .filter((t) => isMineOrUnassigned(t, data.currentUserId))
    .sort(
      (a, b) =>
        urgencyRank(a.urgency) - urgencyRank(b.urgency) ||
        (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"),
    )
    .slice(0, 3);

  return (
    <>
      <LiveRefresh channel="today" watch={[{ table: "tasks" }]} />
      <TodayHero
        data={data}
        actions={
          <>
            {planButton}
            {/* 17י: on a phone it goes to the next row, so "איך זה עובד?", "סדר לי את היום" and the menu share one */}
            {nothingSelected || !addButton ? null : (
              <div className="max-sm:order-1 max-sm:basis-full">{addButton}</div>
            )}
            {/* open on a phone: the menu takes its own row, so it never sticks out of the screen */}
            <div
              className={cn(
                "max-sm:flex-1 max-sm:has-[details[open]]:basis-full",
                nothingSelected && "md:hidden",
              )}
            >
              <TodayMoreMenu csvHref="/export/today" printable={!nothingSelected} />
            </div>
          </>
        }
      />
      <p className="text-muted hidden text-sm print:block">
        {he.app.name} · {he.export.printedOn(formatDate(today))}
      </p>
      {next ? (
        <NextUpCard key={next.entry.task.id} next={next} today={today} weekStart={data.weekStart} />
      ) : null}
      {planned !== null ? (
        <p role="status" className="bg-wash text-ink mb-4 rounded-xl px-4 py-3 font-medium">
          {he.planning.planner.saved(planned)}
        </p>
      ) : null}
      {open.length ? (
        <DaySummaryCard summary={daySummary(open, done, data.overdue.length)} />
      ) : null}
      <TodayAlerts alerts={data.alerts} />
      <OverdueTasks tasks={data.overdue} />

      <div data-tour="today-list">
        {nothingSelected ? (
          suggestions.length ? (
            <TodaySuggestions tasks={suggestions} more={addButton} />
          ) : (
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
          )
        ) : (
          <div className="space-y-6">
            <section>
              <h2 className="sr-only">{he.today.openSection}</h2>
              {open.length ? (
                <p className="mb-2 flex flex-wrap items-center gap-2 text-sm">
                  <Link
                    href={manual ? "/today" : "/today?order=manual"}
                    className={buttonClasses("secondary")}
                  >
                    {manual ? he.stage2.today.manualOff : he.stage2.today.manualOn}
                  </Link>
                  {manual ? <span className="text-muted">{he.stage2.today.manualHint}</span> : null}
                </p>
              ) : null}
              {open.length ? <SwipeHint /> : null}
              {open.length ? (
                <ul aria-label={he.today.openSection} className="space-y-3">
                  {groupByDayPart(open).map((g) => (
                    <li key={g.part}>
                      <details open className="group">
                        <summary className="text-muted flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold [&::-webkit-details-marker]:hidden">
                          <ChevronIcon
                            width={16}
                            height={16}
                            className="transition-transform group-open:rotate-90 motion-reduce:transition-none"
                          />
                          <span>{d.parts[g.part]}</span>
                          <span className="font-normal">({g.entries.length})</span>
                        </summary>
                        <ul className="space-y-2">
                          {g.entries.map((e, i) => (
                            <TodayTaskRow
                              key={`${e.task.id}-${e.task.status}-${e.position}`}
                              manual={
                                manual
                                  ? {
                                      order: open.map((o) => o.task.id),
                                      upId: g.entries[i - 1]?.task.id ?? null,
                                      downId: g.entries[i + 1]?.task.id ?? null,
                                    }
                                  : null
                              }
                              entry={e}
                              today={today}
                              weekStart={data.weekStart}
                              nowMinutes={data.nowMinutes}
                            />
                          ))}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              ) : (
                <div
                  className="tnufa-pop tnufa-hero bg-brand-900 relative overflow-hidden rounded-3xl px-5 py-8 text-center text-white"
                  role="status"
                >
                  <Confetti />
                  <p aria-hidden="true" className="text-4xl">
                    🎉
                  </p>
                  <p className="mt-2 text-xl font-bold text-white">{d.dayDoneTitle}</p>
                  <p className="mt-1">{d.dayDoneBody}</p>
                </div>
              )}
            </section>

            {done.length ? (
              <section>
                <h2 className="text-muted mb-2 text-sm font-semibold">{he.today.doneSection}</h2>
                <ul aria-label={he.today.doneSection} className="space-y-2">
                  {done.map((e) => (
                    <TodayTaskRow
                      key={`${e.task.id}-${e.task.status}`}
                      entry={e}
                      today={today}
                      weekStart={data.weekStart}
                      nowMinutes={data.nowMinutes}
                    />
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </div>
      {/* 17ו: below the list, so the tasks come first */}
      <div className="mt-6">
        {habits}
        <WeeklyFocusCard focus={focus} />
        {tip ? <TipCard tip={tip} /> : null}
        <InstallBanner />
      </div>
    </>
  );
}
