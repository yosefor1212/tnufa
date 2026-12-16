"use client";

import type { CSSProperties, PointerEventHandler } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import type { ScheduleTask } from "../types";

const TONE: Record<string, string> = {
  urgent: "border-s-red-600",
  medium: "border-s-amber-600",
  general: "border-s-slate-500",
};

/** One task in the calendar: title, hour and item, and the "move" button (13א). */
export function TaskChip({
  task,
  style,
  className,
  onMoveClick,
  ...pointer
}: {
  task: ScheduleTask;
  style?: CSSProperties;
  className?: string;
  onMoveClick: () => void;
  onPointerDown: PointerEventHandler;
  onPointerMove: PointerEventHandler;
  onPointerUp: PointerEventHandler;
  onPointerCancel: PointerEventHandler;
}) {
  const s = he.schedule;
  const p = he.planning;
  const draggable = task.canEdit && !task.done;
  return (
    <div
      {...pointer}
      style={style}
      data-task-id={task.id}
      className={cn(
        "bg-brand-50 border-line flex min-w-0 items-start gap-1 overflow-hidden rounded-lg border border-s-4 py-0.5 ps-2 pe-0.5 text-sm",
        task.urgency ? TONE[task.urgency] : "border-s-brand-700",
        draggable && "cursor-grab select-none md:touch-none",
        task.done && "bg-white",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <p className={cn("truncate font-medium", task.done && "line-through")}>
          {task.kind !== "task" ? (
            <span aria-hidden="true">{p.kind.symbol[task.kind]} </span>
          ) : null}
          {task.title}
        </p>
        <p className="text-muted truncate text-xs">
          {task.at ? (
            <>
              <bdi dir="ltr">{task.at}</bdi> ·{" "}
            </>
          ) : null}
          {task.urgency ? `${p.urgency[task.urgency]} · ` : null}
          {task.itemName}
        </p>
      </div>
      {draggable ? (
        <button
          type="button"
          onClick={onMoveClick}
          aria-label={s.moveLabel(task.title)}
          className="text-brand-800 min-h-11 min-w-11 shrink-0 self-center rounded-md px-2 text-xs font-semibold underline-offset-2 hover:bg-white hover:underline"
        >
          {s.move}
        </button>
      ) : null}
    </div>
  );
}
