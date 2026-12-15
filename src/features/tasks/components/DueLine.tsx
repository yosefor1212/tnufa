import { formatDate, isOverdue, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";

/** "Due: …" under an open task, red once the date has passed. */
export function DueLine({ dueOn, timeZone }: { dueOn: string; timeZone: string }) {
  const today = todayIn(timeZone);
  if (isOverdue(dueOn, today)) {
    return (
      <p className="text-sm font-medium text-red-700">{he.tasks.overdue(formatDate(dueOn))}</p>
    );
  }
  return (
    <p className="text-muted text-sm">
      {dueOn === today ? he.tasks.dueToday : he.tasks.due(formatDate(dueOn))}
    </p>
  );
}
