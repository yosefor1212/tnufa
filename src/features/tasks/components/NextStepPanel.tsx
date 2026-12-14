"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { FormMessage, SelectField } from "@/components/ui";
import type { TaskRow } from "@/types/database";
import { setNextTask } from "../actions";
import type { TaskActionResult } from "../types";
import { AddToTodayButton } from "./TodayToggle";

type Props = {
  itemId: string;
  next: TaskRow | null;
  openTasks: TaskRow[];
  inToday: boolean;
  canEdit: boolean;
};

/**
 * The item's "next step": one open task. When it gets completed the panel asks
 * for a new one (the old id stays until a new step is picked).
 */
export function NextStepPanel({ itemId, next, openTasks, inToday, canEdit }: Props) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<TaskActionResult>();
  const nextDone = next?.status === "done";
  const nextOpen = next && !nextDone ? next : null;

  return (
    <div
      className={
        nextDone
          ? "space-y-3 rounded-xl bg-amber-50 p-3"
          : "bg-brand-50/60 space-y-3 rounded-xl p-3"
      }
      aria-busy={pending}
    >
      {nextDone ? (
        <div role="status">
          <p className="font-semibold">{he.tasks.nextDoneTitle}</p>
          <p className="text-sm">{he.tasks.nextDoneBody}</p>
        </div>
      ) : (
        <div>
          <p className="text-muted text-sm">{he.tasks.nextStep}</p>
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

      {canEdit && openTasks.length ? (
        <SelectField
          id="next-step"
          label={he.tasks.chooseNext}
          value={nextOpen?.id ?? ""}
          disabled={pending}
          onChange={(e) => {
            const value = e.currentTarget.value || null;
            startTransition(async () => setResult(await setNextTask(itemId, value)));
          }}
        >
          <option value="">{he.tasks.chooseNextPlaceholder}</option>
          {openTasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </SelectField>
      ) : null}
      {canEdit && !openTasks.length && (nextDone || !next) ? (
        <p className="text-muted text-sm">{he.tasks.noOpenTasks}</p>
      ) : null}
      <FormMessage message={result?.error} />
    </div>
  );
}
