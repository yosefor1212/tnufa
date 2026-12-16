"use client";

import { he } from "@/lib/i18n/he";
import { Explain } from "@/components/ui";
import type { TaskRow } from "@/types/database";
import { AddToTodayButton } from "./TodayToggle";

type Props = {
  next: TaskRow | null;
  openTasks: TaskRow[];
  inToday: boolean;
  canEdit: boolean;
};

/**
 * The item's "next step": one open task. When it gets completed the panel asks
 * for a new one (the old id stays until a new step is picked). 17ז: picked with the ☆ on a task.
 */
export function NextStepPanel({ next, openTasks, inToday, canEdit }: Props) {
  const nextDone = next?.status === "done";
  const nextOpen = next && !nextDone ? next : null;

  return (
    <div
      className={
        nextDone
          ? "space-y-3 rounded-xl bg-amber-50 p-3"
          : "bg-brand-50/60 space-y-3 rounded-xl p-3"
      }
    >
      {nextDone ? (
        <div role="status">
          <p className="font-semibold">{he.tasks.nextDoneTitle}</p>
          <p className="text-sm">{he.tasks.nextDoneBody}</p>
        </div>
      ) : (
        <div>
          <p className="text-muted flex items-center gap-1 text-sm">
            {he.tasks.nextStep}
            <Explain term="nextStep" />
          </p>
          <p className="font-semibold break-words">
            {nextOpen ? (
              nextOpen.title
            ) : (
              <span className="text-muted font-normal">{he.tasks.noNextStep}</span>
            )}
          </p>
        </div>
      )}

      {nextOpen && canEdit ? <AddToTodayButton taskId={nextOpen.id} inToday={inToday} /> : null}

      {canEdit && openTasks.length && !nextOpen ? (
        <p className="text-muted text-sm">{he.tasks.starHint}</p>
      ) : null}
      {canEdit && !openTasks.length && (nextDone || !next) ? (
        <p className="text-muted text-sm">{he.tasks.noOpenTasks}</p>
      ) : null}
    </div>
  );
}
