import { formatLongDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, cn } from "@/components/ui";
import type { ScheduleTask } from "../types";

/** The same days as a plain list (13א): one heading per day, tasks by hour. */
export function ScheduleList({
  days,
  tasks,
  onMoveClick,
}: {
  days: string[];
  tasks: ScheduleTask[];
  onMoveClick: (task: ScheduleTask) => void;
}) {
  const s = he.schedule;
  return (
    <div className="space-y-6">
      {days.map((d) => {
        const list = tasks
          .filter((t) => t.date === d)
          .sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""));
        return (
          <section key={d} aria-labelledby={`day-${d}`} className="space-y-2">
            <h2 id={`day-${d}`} className="text-lg font-semibold">
              {formatLongDate(d)}
            </h2>
            {list.length ? (
              <ul className="border-line divide-line divide-y rounded-2xl border bg-white">
                {list.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 px-3 py-2">
                    <span className="text-muted w-14 shrink-0 text-sm">
                      {t.at ? <bdi dir="ltr">{t.at}</bdi> : s.noTime}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block break-words", t.done && "line-through")}>
                        {t.title}
                      </span>
                      <span className="text-muted block text-sm">{t.itemName}</span>
                    </span>
                    {t.canEdit && !t.done ? (
                      <Button
                        variant="secondary"
                        className="text-sm"
                        aria-label={s.moveLabel(t.title)}
                        onClick={() => onMoveClick(t)}
                      >
                        {s.move}
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">{s.emptyDay}</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
