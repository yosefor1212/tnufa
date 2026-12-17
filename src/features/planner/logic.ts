import { addDays, isOverdue, type LocalDate } from "@/lib/dates";
import { urgencyRank } from "@/lib/planning";
import type { TaskUrgency } from "@/types/database";

export type PlanTask = {
  id: string;
  title: string;
  itemId: string;
  itemName: string;
  scheduledOn: string | null;
  dueOn: string | null;
  durationMin: number | null;
  urgency: TaskUrgency | null;
};

export type PlanDay = {
  date: LocalDate;
  /** Planned for this day. */
  planned: PlanTask[];
  /** Due this day but not planned yet. */
  due: PlanTask[];
  /** Minutes of the planned tasks that have a duration. */
  minutes: number;
};

export type PlanPeriod = {
  days: PlanDay[];
  /** Open tasks with no planned day: the ones to place (late and due-in-period first). */
  unplanned: PlanTask[];
  totalPlanned: number;
  totalMinutes: number;
};

const MAX_UNPLANNED = 100;

/**
 * The plan of a week or a month (stage 2 part 5), pure. Only open tasks. A week shows all seven days;
 * a month shows only the days that have something.
 */
export function buildPlanPeriod(input: {
  start: LocalDate;
  end: LocalDate;
  tasks: PlanTask[];
  today: LocalDate;
  keepEmptyDays: boolean;
}): PlanPeriod {
  const { start, end, tasks, today } = input;
  const days: PlanDay[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const planned = tasks.filter((t) => t.scheduledOn === d);
    const due = tasks.filter((t) => !t.scheduledOn && t.dueOn === d);
    if (!input.keepEmptyDays && !planned.length && !due.length) continue;
    days.push({
      date: d,
      planned,
      due,
      minutes: planned.reduce((n, t) => n + (t.durationMin ?? 0), 0),
    });
  }
  const rank = (t: PlanTask) =>
    isOverdue(t.dueOn, today) ? 0 : t.dueOn && t.dueOn >= start && t.dueOn <= end ? 1 : 2;
  const unplanned = tasks
    .filter((t) => !t.scheduledOn)
    .sort(
      (a, b) =>
        rank(a) - rank(b) ||
        urgencyRank(a.urgency) - urgencyRank(b.urgency) ||
        (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999"),
    )
    .slice(0, MAX_UNPLANNED);
  return {
    days,
    unplanned,
    totalPlanned: days.reduce((n, d) => n + d.planned.length, 0),
    totalMinutes: days.reduce((n, d) => n + d.minutes, 0),
  };
}
