"use client";

import { useOptimistic, useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, cn } from "@/components/ui";
import {
  MAX_CHECKLIST,
  MAX_CHECKLIST_TITLE,
  applyChecklistOp,
  checklistProgress,
  type ChecklistEntry,
  type ChecklistOp,
} from "@/lib/planning";
import { editChecklist } from "../checklist-actions";

type Props = {
  taskId: string;
  itemId: string;
  taskTitle: string;
  entries: ChecklistEntry[];
  canEdit: boolean;
  /** Open when the task's edit panel is open (also for an empty list, to add the first one). */
  defaultOpen?: boolean;
};

/** Subtasks of a task (12ב): tick, add, remove, with a "2/5" counter in the summary. */
export function TaskChecklist({ taskId, itemId, taskTitle, entries, canEdit, defaultOpen }: Props) {
  const c = he.planning.checklist;
  const [list, setOptimistic] = useOptimistic(entries, applyChecklistOp);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string>();
  const { done, total } = checklistProgress(list);
  const inputId = `checklist-new-${taskId}`;

  const run = (change: ChecklistOp, after?: () => void) =>
    startTransition(async () => {
      setOptimistic(change);
      const r = await editChecklist(taskId, itemId, change);
      setError(r.error);
      if (!r.error) after?.();
    });

  return (
    <details open={defaultOpen} className="mt-1">
      <summary className="text-brand-700 inline-flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium">
        <span aria-hidden="true">☑</span>
        <span>{c.legend}</span>
        {total ? (
          <span>
            <span aria-hidden="true">
              (<bdi dir="ltr">{c.count(done, total)}</bdi>)
            </span>
            <span className="sr-only">{c.countLabel(done, total)}</span>
          </span>
        ) : null}
      </summary>
      <div className="space-y-2 pb-2">
        {list.length ? (
          <ul className="space-y-1">
            {list.map((e) => {
              const id = `checklist-${taskId}-${e.id}`;
              const temp = e.id.startsWith("new-");
              return (
                <li key={e.id} className="flex items-center gap-2">
                  <input
                    id={id}
                    type="checkbox"
                    checked={e.done}
                    disabled={!canEdit || temp}
                    onChange={(ev) =>
                      run({ op: "toggle", id: e.id, done: ev.currentTarget.checked })
                    }
                    className="accent-brand-700 size-5 shrink-0"
                  />
                  <label
                    htmlFor={id}
                    className={cn(
                      "flex min-h-11 flex-1 items-center break-words",
                      e.done && "text-muted line-through",
                    )}
                  >
                    {e.title}
                  </label>
                  {canEdit ? (
                    <Button
                      variant="ghost"
                      className="text-muted px-3 text-sm"
                      aria-label={c.removeLabel(e.title)}
                      disabled={temp}
                      onClick={() => run({ op: "remove", id: e.id })}
                    >
                      {c.remove}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
        {canEdit && list.length < MAX_CHECKLIST ? (
          <form
            noValidate
            className="flex gap-2"
            aria-busy={pending}
            onSubmit={(ev) => {
              ev.preventDefault();
              const value = title.trim();
              if (!value) return setError(c.errors.title);
              run({ op: "add", title: value }, () => setTitle(""));
            }}
          >
            <label htmlFor={inputId} className="sr-only">
              {c.addLabel(taskTitle)}
            </label>
            <input
              id={inputId}
              value={title}
              onChange={(ev) => setTitle(ev.currentTarget.value)}
              maxLength={MAX_CHECKLIST_TITLE}
              placeholder={c.placeholder}
              className="border-line block min-h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-base"
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={pending}
              aria-label={c.addButtonLabel(taskTitle)}
            >
              {c.add}
            </Button>
          </form>
        ) : null}
        <FormMessage message={error} />
      </div>
    </details>
  );
}
