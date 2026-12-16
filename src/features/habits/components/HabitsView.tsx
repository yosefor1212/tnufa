import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { Card, EmptyState, PageHeader } from "@/components/ui";
import type { Habit, HabitsData } from "../types";
import { HabitCheck, HabitPlusOne } from "./HabitCheck";
import { NewHabit } from "./NewHabit";
import { YearMap } from "./YearMap";

/** 17ז: several times a day or a weekly target: "+1" with dots, not a single check. */
export const counted = (habit: Habit) =>
  habit.stats.unit === "week" || habit.stats.progress.target > 1;

export const streakText = (unit: "day" | "week", n: number) =>
  unit === "week" ? he.habits.streakWeeks(n) : he.habits.streak(n);

/** The habits screen (14ב): each habit with its streak, best, the last year and today's check. */
export function HabitsView({ data }: { data: HabitsData }) {
  const h = he.habits;
  return (
    <div className="space-y-5">
      <PageHeader
        title={h.title}
        subtitle={h.subtitle}
        actions={data.habits.length ? <NewHabit /> : null}
      />
      <div data-tour="habits-list">
        {data.habits.length ? (
          <ul className="space-y-4" aria-label={h.title}>
            {data.habits.map((habit) => (
              <li key={habit.seriesId}>
                <Card>
                  <div className="flex items-start gap-3">
                    {habit.openTaskId && habit.canEdit && !counted(habit) ? (
                      <HabitCheck taskId={habit.openTaskId} title={habit.title} />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-semibold break-words">{habit.title}</h2>
                      <p className="text-muted text-sm">
                        {habit.ruleLabel} ·{" "}
                        <Link
                          href={`/items/${habit.itemId}`}
                          aria-label={h.openItem(habit.itemName)}
                          className="hover:text-brand-700 inline-flex min-h-11 items-center underline underline-offset-2"
                        >
                          {habit.itemName}
                        </Link>
                      </p>
                      {habit.stats.doneToday ? (
                        <p className="text-brand-800 mt-1 text-sm font-medium">✓ {h.doneToday}</p>
                      ) : habit.stats.dueToday ? (
                        <p className="mt-1 text-sm font-medium text-amber-800">{h.dueToday}</p>
                      ) : null}
                      {counted(habit) ? (
                        <div className="mt-2">
                          <HabitPlusOne
                            taskId={habit.canEdit ? habit.openTaskId : null}
                            title={habit.title}
                            count={habit.stats.progress.count}
                            target={habit.stats.progress.target}
                            week={habit.stats.unit === "week"}
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <dl className="my-3 grid grid-cols-3 gap-2 text-center">
                    <div className="bg-surface rounded-2xl p-2">
                      <dt className="text-muted text-sm">{h.streakLabel}</dt>
                      <dd className="text-brand-800 text-xl font-bold" data-testid="habit-streak">
                        {streakText(habit.stats.unit, habit.stats.current)}
                      </dd>
                    </div>
                    <div className="bg-surface rounded-2xl p-2">
                      <dt className="text-muted text-sm">{h.best}</dt>
                      <dd className="text-xl font-bold">
                        {streakText(habit.stats.unit, habit.stats.best)}
                      </dd>
                    </div>
                    <div className="bg-surface rounded-2xl p-2">
                      <dt className="text-muted text-sm">{h.yearCount}</dt>
                      <dd className="text-xl font-bold">{h.times(habit.yearDays)}</dd>
                    </div>
                  </dl>
                  <YearMap title={habit.title} weeks={habit.map} days={habit.yearDays} />
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={h.empty} body={h.emptyBody} action={<NewHabit />} />
        )}
      </div>
    </div>
  );
}
