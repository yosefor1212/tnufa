"use client";

import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from "@/components/ui/icons";
import { he } from "@/lib/i18n/he";
import { UrgencyChip } from "@/features/tasks";
import type { PlanCandidate } from "../types";

const t = he.planning.planner;
const iconButton =
  "text-muted hover:bg-surface hover:text-ink inline-flex min-h-11 min-w-11 flex-col items-center justify-center rounded-xl px-1 text-xs font-medium " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

/** One task in the planner: its time (if placed), details, and move / remove buttons. */
export function PlanRow({
  task,
  time,
  onUp,
  onDown,
  onRemove,
}: {
  task: PlanCandidate;
  /** "09:00–09:30", or null when it didn't fit. */
  time: string | null;
  onUp: (() => void) | null;
  onDown: (() => void) | null;
  onRemove: () => void;
}) {
  const minutes = task.durationMin ?? 30;
  return (
    <li className="border-line flex items-center gap-3 border-b py-2 last:border-b-0">
      {time ? (
        <span className="text-ink w-28 shrink-0 font-semibold tabular-nums">
          <bdi dir="ltr">{time}</bdi>
        </span>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="text-ink font-medium break-words">{task.title}</p>
        <p className="text-muted flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span>{task.itemName}</span>
          <span aria-hidden="true">·</span>
          <span>{he.planning.duration.minutes(minutes)}</span>
          {task.urgency ? <UrgencyChip urgency={task.urgency} /> : null}
          {task.fixedAt ? (
            <span className="bg-surface text-ink rounded-full px-2 text-xs font-medium">
              {t.fixed}
            </span>
          ) : null}
        </p>
      </div>
      {task.fixedAt ? null : (
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            className={iconButton}
            onClick={onUp ?? undefined}
            disabled={!onUp}
            aria-label={t.moveUp(task.title)}
          >
            <ArrowUpIcon className="size-5" />
            {t.upShort}
          </button>
          <button
            type="button"
            className={iconButton}
            onClick={onDown ?? undefined}
            disabled={!onDown}
            aria-label={t.moveDown(task.title)}
          >
            <ArrowDownIcon className="size-5" />
            {t.downShort}
          </button>
        </div>
      )}
      <button
        type="button"
        className={iconButton}
        onClick={onRemove}
        aria-label={t.remove(task.title)}
      >
        <CloseIcon className="size-5" />
        {t.removeShort}
      </button>
    </li>
  );
}
