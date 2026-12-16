import Link from "next/link";
import { he } from "@/lib/i18n/he";
import type { HabitsData } from "../types";
import { HabitCheck, HabitPlusOne } from "./HabitCheck";
import { counted } from "./HabitsView";

/**
 * 17ז: today's habits on the Today screen: the ones still waiting for today (or this week), with
 * the same check or "+1" and dots as the habits screen. Nothing waiting = nothing shown.
 */
export function TodayHabits({ data }: { data: HabitsData }) {
  const h = he.habits;
  const waiting = data.habits.filter(
    (x) => x.canEdit && x.openTaskId && (x.stats.dueToday || counted(x)) && !x.stats.doneToday,
  );
  if (!waiting.length) return null;
  return (
    <section
      aria-labelledby="today-habits-title"
      className="border-line mb-4 rounded-2xl border bg-white px-4 py-3 print:hidden"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="today-habits-title" className="font-semibold">
          {h.todayTitle}
        </h2>
        <Link href="/habits" className="text-brand-700 inline-flex min-h-11 items-center text-sm">
          {h.allHabits}
        </Link>
      </div>
      <ul className="divide-line divide-y" aria-label={h.todayTitle}>
        {waiting.map((habit) => (
          <li key={habit.seriesId} className="flex flex-wrap items-center gap-3 py-2">
            {counted(habit) ? null : <HabitCheck taskId={habit.openTaskId!} title={habit.title} />}
            <span className="min-w-0 flex-1 font-medium break-words">{habit.title}</span>
            {counted(habit) ? (
              <HabitPlusOne
                taskId={habit.openTaskId}
                title={habit.title}
                count={habit.stats.progress.count}
                target={habit.stats.progress.target}
                week={habit.stats.unit === "week"}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
