"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { formatShortDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { FormMessage, PageHeader, buttonClasses, cn } from "@/components/ui";
import { shiftCalendar, type CalendarView } from "@/lib/planning";
import { moveTask } from "../actions";
import type { ScheduleData, ScheduleTask } from "../types";
import { CalendarGrid, type DropTarget } from "./CalendarGrid";
import { MoveDialog } from "./MoveDialog";
import { ScheduleList } from "./ScheduleList";

type Move = { id: string; date: string; time: string | null };

/** The day/week calendar page (13א). */
export function ScheduleView({ data }: { data: ScheduleData }) {
  const s = he.schedule;
  const { params, days, today } = data;
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [moving, setMoving] = useState<ScheduleTask | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [, startTransition] = useTransition();
  const [all, applyMove] = useOptimistic(
    [...data.tasks, ...data.unplanned],
    (list: ScheduleTask[], m: Move) =>
      list.map((t) => (t.id === m.id ? { ...t, date: m.date, at: m.time } : t)),
  );
  const shown = all.filter((t) => t.date && days.includes(t.date));
  const unplanned = all.filter((t) => !t.date);

  const move = async (task: ScheduleTask, date: string, time: string | null) => {
    let result = {} as Awaited<ReturnType<typeof moveTask>>;
    await new Promise<void>((done) =>
      startTransition(async () => {
        applyMove({ id: task.id, date, time });
        result = await moveTask(task.id, date, time);
        done();
      }),
    );
    if (result.error) setMessage({ text: result.error, error: true });
    else if (!result.fieldErrors) {
      const when = `${formatShortDate(date)}${time ? ` ${time}` : ""}`;
      setMessage({ text: s.moved(task.title, when), error: false });
    }
    return result;
  };
  const link = (view: CalendarView, date: string) => `/calendar?view=${view}&date=${date}`;

  return (
    <>
      <PageHeader
        title={s.title}
        actions={
          params.view === "day" && params.date === today ? (
            <Link href="/today/plan" className={buttonClasses("secondary")}>
              {s.planDay}
            </Link>
          ) : undefined
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <nav aria-label={s.viewsLabel} className="bg-surface flex rounded-xl p-1">
          {(["day", "week"] as const).map((v) => (
            <Link
              key={v}
              href={link(v, params.date)}
              aria-current={params.view === v ? "page" : undefined}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg px-4",
                params.view === v ? "bg-white font-semibold shadow-sm" : "text-muted",
              )}
            >
              {s.views[v]}
            </Link>
          ))}
        </nav>
        <Link
          href={link(params.view, shiftCalendar(params, 1))}
          className={buttonClasses("secondary")}
          aria-label={s.next[params.view]}
        >
          <span aria-hidden="true">→</span>
          {s.nextShort}
        </Link>
        <Link href={link(params.view, today)} className={buttonClasses("secondary")}>
          {s.today}
        </Link>
        <Link
          href={link(params.view, shiftCalendar(params, -1))}
          className={buttonClasses("secondary")}
          aria-label={s.prev[params.view]}
        >
          {s.prevShort}
          <span aria-hidden="true">←</span>
        </Link>
        <button
          type="button"
          onClick={() => setLayout(layout === "grid" ? "list" : "grid")}
          className={buttonClasses("ghost", "ms-auto")}
        >
          {layout === "grid" ? s.list : s.grid}
        </button>
      </div>
      <div aria-live="polite" className="mb-3">
        {message ? (
          <FormMessage message={message.text} tone={message.error ? "error" : "success"} />
        ) : null}
      </div>
      {layout === "grid" ? (
        <>
          <p className="text-muted mb-3 text-sm">{s.dragHint}</p>
          <CalendarGrid
            days={days}
            today={today}
            gridStart={data.gridStart}
            gridEnd={data.gridEnd}
            tasks={shown}
            unplanned={unplanned}
            onDrop={(task, target: DropTarget) => void move(task, target.date, target.time)}
            onMoveClick={setMoving}
          />
        </>
      ) : (
        <ScheduleList days={days} tasks={shown} onMoveClick={setMoving} />
      )}
      {moving ? (
        <MoveDialog
          task={moving}
          defaultDate={params.date}
          onClose={() => setMoving(null)}
          onMove={(date, time) => move(moving, date, time)}
        />
      ) : null}
    </>
  );
}
