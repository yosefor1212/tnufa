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
  // 17ז: the whole chip is the "העברה" button (no extra button on every task); a mouse drags it
  const Root = draggable ? "button" : "div";
  return (
    <Root
      {...pointer}
      {...(draggable ? { type: "button" as const, onClick: onMoveClick } : {})}
      style={style}
      data-task-id={task.id}
      className={cn(
        "bg-brand-50 border-line flex min-h-11 w-full min-w-0 items-start gap-1 overflow-hidden rounded-lg border border-s-4 py-0.5 ps-2 pe-1 text-start text-sm",
        draggable &&
          "hover:border-brand-700 focus-visible:outline-brand-700 focus-visible:outline-2 focus-visible:outline-offset-1",
        task.urgency ? TONE[task.urgency] : "border-s-brand-700",
        draggable && "cursor-grab select-none md:touch-none",
        task.done && "bg-white",
        className,
      )}
    >
      <span className="block min-w-0 flex-1">
        {draggable ? <span className="sr-only">{s.move}: </span> : null}
        <span className={cn("block truncate font-medium", task.done && "line-through")}>
          {task.kind !== "task" ? (
            <span aria-hidden="true">{p.kind.symbol[task.kind]} </span>
          ) : null}
          {task.title}
        </span>
        <span className="text-muted block truncate text-xs">
          {task.at ? (
            <>
              <bdi dir="ltr">{task.at}</bdi> ·{" "}
            </>
          ) : null}
          {task.urgency ? `${p.urgency[task.urgency]} · ` : null}
          {task.itemName}
        </span>
      </span>
    </Root>
  );
}
