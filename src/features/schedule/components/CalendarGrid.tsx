"use client";

import Link from "next/link";
import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { formatShortDate, formatWeekday, formatWeekdayShort, minutesToTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { dropTime, layoutDay } from "@/lib/planning";
import type { ScheduleTask } from "../types";
import { TaskChip } from "./TaskChip";

/** Pixels per minute: an hour is 72px, so a 15-minute task is still readable. */
const PX = 1.2;

export type DropTarget = { date: string; time: string | null };

type Drag = { task: ScheduleTask; x: number; y: number; target: DropTarget | null };

/** Finds the column (and the hour) under the pointer. */
function targetAt(x: number, y: number, gridStart: number, gridEnd: number): DropTarget | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-drop-date]");
  if (!el) return null;
  const date = el.dataset.dropDate!;
  if (el.dataset.dropZone !== "timed") return { date, time: null };
  const offset = (y - el.getBoundingClientRect().top) / PX;
  return { date, time: dropTime(offset, gridStart, gridEnd) };
}

/**
 * Days side by side (right to left), hours down. Tasks with an hour sit at their time, the others
 * in the "no hour" strip. Dragging (mouse or finger) moves a task; the "move" button on every task
 * does the same for the keyboard and screen readers.
 */
export function CalendarGrid({
  days,
  today,
  gridStart,
  gridEnd,
  tasks,
  unplanned,
  onDrop,
  onMoveClick,
}: {
  days: string[];
  today: string;
  gridStart: number;
  gridEnd: number;
  tasks: ScheduleTask[];
  /** Open tasks without a day, dragged in from the tray under the grid. */
  unplanned: ScheduleTask[];
  onDrop: (task: ScheduleTask, target: DropTarget) => void;
  onMoveClick: (task: ScheduleTask) => void;
}) {
  const s = he.schedule;
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<{ x: number; y: number; task: ScheduleTask } | null>(null);
  const dragged = useRef(false);
  const hours = Array.from({ length: (gridEnd - gridStart) / 60 }, (_, i) => gridStart + i * 60);

  const onPointerDown = (e: ReactPointerEvent, task: ScheduleTask) => {
    // 17ו: dragging is for a mouse; on a phone the "העברה" button moves a task (a finger scrolls)
    if (e.pointerType !== "mouse" || e.button !== 0 || !task.canEdit || task.done) return;
    const hit = (e.target as HTMLElement).closest("button, a");
    if (hit && hit !== e.currentTarget) return;
    start.current = { x: e.clientX, y: e.clientY, task };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const s0 = start.current;
    if (!s0) return;
    if (!drag && Math.hypot(e.clientX - s0.x, e.clientY - s0.y) < 6) return;
    setDrag({
      task: s0.task,
      x: e.clientX,
      y: e.clientY,
      target: targetAt(e.clientX, e.clientY, gridStart, gridEnd),
    });
  };
  const onPointerUp = () => {
    const d = drag;
    start.current = null;
    setDrag(null);
    // the click that ends a drag is not a "העברה" click
    if (d) {
      dragged.current = true;
      setTimeout(() => (dragged.current = false), 0);
    }
    if (d?.target && (d.target.date !== d.task.date || d.target.time !== d.task.at)) {
      onDrop(d.task, d.target);
    }
  };
  const chip = (task: ScheduleTask, style?: React.CSSProperties, className?: string) => (
    <TaskChip
      key={task.id}
      task={task}
      style={style}
      className={cn(className, drag?.task.id === task.id && "opacity-40")}
      onPointerDown={(e) => onPointerDown(e, task)}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        start.current = null;
        setDrag(null);
      }}
      onMoveClick={() => !dragged.current && onMoveClick(task)}
    />
  );

  return (
    <div className="space-y-6">
      <div className="border-line overflow-x-auto rounded-3xl border bg-white">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `3.5rem repeat(${days.length}, minmax(${days.length > 1 ? "5.75rem" : "0"}, 1fr))`,
          }}
        >
          {/* header row */}
          <div className="border-line border-b" aria-hidden="true" />
          {days.map((d) => (
            <div
              key={d}
              className={cn(
                "border-line border-s border-b px-2 py-2 text-center",
                d === today && "bg-brand-50",
              )}
            >
              <Link
                href={`/calendar?view=day&date=${d}`}
                aria-current={d === today ? "date" : undefined}
                className="inline-flex min-h-11 min-w-11 flex-col items-center justify-center px-1 font-semibold"
              >
                <span className="leading-tight text-balance">{formatWeekday(d)}</span>
                <bdi dir="ltr" className="text-muted text-sm font-normal">
                  {formatShortDate(d)}
                </bdi>
              </Link>
            </div>
          ))}

          {/* tasks without an hour */}
          <div className="text-muted border-line border-b px-1 py-2 text-xs">{s.allDay}</div>
          {days.map((d) => (
            <div
              key={d}
              data-drop-date={d}
              data-drop-zone="day"
              aria-label={`${s.allDay} ${formatWeekdayShort(d)} ${formatShortDate(d)}`}
              role="group"
              className={cn(
                "border-line min-h-14 space-y-1 border-s border-b p-1",
                drag?.target?.date === d && drag.target.time === null && "bg-brand-100",
              )}
            >
              {tasks.filter((t) => t.date === d && !t.at).map((t) => chip(t))}
            </div>
          ))}

          {/* hours */}
          <div
            className="relative"
            style={{ height: (gridEnd - gridStart) * PX }}
            aria-hidden="true"
          >
            {hours.map((h) => (
              <span
                key={h}
                className="text-muted absolute inset-x-0 px-1 text-xs"
                style={{ top: (h - gridStart) * PX }}
              >
                <bdi dir="ltr">{minutesToTime(h)}</bdi>
              </span>
            ))}
          </div>
          {days.map((d) => {
            const timed = tasks.filter((t) => t.date === d && t.at);
            const placed = layoutDay(
              timed.map((t) => ({ id: t.id, at: t.at!, durationMin: t.durationMin })),
              gridStart,
            );
            return (
              <div
                key={d}
                data-drop-date={d}
                data-drop-zone="timed"
                role="group"
                aria-label={`${formatWeekdayShort(d)} ${formatShortDate(d)}`}
                className={cn(
                  "border-line relative border-s",
                  drag?.target?.date === d && drag.target.time && "bg-brand-50",
                )}
                style={{
                  height: (gridEnd - gridStart) * PX,
                  backgroundImage: `repeating-linear-gradient(to bottom, var(--color-line) 0 1px, transparent 1px ${60 * PX}px)`,
                }}
              >
                {placed.map((p) => {
                  const task = timed.find((t) => t.id === p.id)!;
                  return chip(
                    task,
                    {
                      top: p.top * PX,
                      height: Math.max(p.height * PX, 44),
                      insetInlineStart: `calc(${(p.lane / p.lanes) * 100}% + 2px)`,
                      width: `calc(${100 / p.lanes}% - 4px)`,
                    },
                    "absolute",
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <section aria-labelledby="unplanned-title" className="space-y-2">
        <h2 id="unplanned-title" className="text-lg font-semibold">
          {s.unplanned} ({unplanned.length})
        </h2>
        {unplanned.length ? (
          <>
            <p className="text-muted text-sm">{s.unplannedHint}</p>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {unplanned.map((t) => (
                <li key={t.id} className="min-w-0">
                  {chip(t)}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-muted">{s.unplannedEmpty}</p>
        )}
      </section>
      {drag ? (
        <div
          aria-hidden="true"
          className="bg-brand-700 pointer-events-none fixed z-50 rounded-lg px-2 py-1 text-sm text-white shadow-lg"
          style={{ left: drag.x + 12, top: drag.y + 12 }}
        >
          {drag.task.title}
          {drag.target ? (
            <span className="ms-2 font-semibold">
              <bdi dir="ltr">
                {formatShortDate(drag.target.date)}
                {drag.target.time ? ` ${drag.target.time}` : ""}
              </bdi>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
