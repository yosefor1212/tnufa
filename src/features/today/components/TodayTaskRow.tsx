"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { formatDate, formatShortDate, isOverdue } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage, cn } from "@/components/ui";
import { FocusIcon, PostponeIcon } from "@/components/ui/icons";
import {
  TaskEditDialog,
  TaskMeta,
  TaskRowButton,
  URGENCY_TONE,
  UrgencyBar,
  postponeToTomorrow,
  setTaskDone,
} from "@/features/tasks";
import type { TodayEntry } from "../types";

type Result = { error?: string } | undefined;

const ROW_ACTION =
  "text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand-700 inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-xl px-2 text-sm focus-visible:outline-2 print:hidden";

/**
 * One row of the today list: complete toggle, the task (a click opens editing), its item, and two
 * small actions: focus on it, postpone it to tomorrow (17ב).
 */
export function TodayTaskRow({
  entry,
  today,
  weekStart,
}: {
  entry: TodayEntry;
  today: string;
  weekStart: number;
}) {
  const { task } = entry;
  const [pending, startTransition] = useTransition();
  const [done, setDoneOptimistic] = useOptimistic(task.status === "done");
  const [result, setResult] = useState<Result>();
  const [editing, setEditing] = useState(false);
  const t = he.today;

  return (
    <li
      className={cn(
        "relative flex items-start gap-1 rounded-2xl border px-2 py-1",
        done ? "border-brand-100 bg-brand-50" : "border-line bg-white shadow-sm",
      )}
      aria-busy={pending}
    >
      {!done ? <UrgencyBar urgency={task.urgency} /> : null}
      <CheckButton
        checked={done}
        label={done ? he.tasks.reopen(task.title) : he.tasks.complete(task.title)}
        tone={task.urgency ? URGENCY_TONE[task.urgency] : null}
        onClick={() =>
          startTransition(async () => {
            setDoneOptimistic(!done);
            setResult(await setTaskDone(task.id, !done));
          })
        }
      />
      <div className="min-w-0 flex-1">
        <TaskRowButton label={he.tasks.editLabel(task.title)} onClick={() => setEditing(true)}>
          <p className={cn("break-words", done ? "text-brand-900 line-through" : "font-medium")}>
            {task.title}
          </p>
          {!done ? <TaskMeta task={task} today={today} /> : null}
        </TaskRowButton>
        <p className="text-muted flex flex-wrap gap-x-3 px-1 pb-2 text-sm">
          <Link
            href={`/items/${entry.itemId}`}
            className="hover:text-brand-700 underline-offset-2 hover:underline"
          >
            {entry.itemName}
          </Link>
          {entry.assigneeName ? <span>{t.assignee(entry.assigneeName)}</span> : null}
          {!done && task.due_on ? (
            isOverdue(task.due_on, today) ? (
              <span className="font-medium text-red-700">
                {he.tasks.overdue(formatDate(task.due_on))}
              </span>
            ) : (
              <span>
                {task.due_on === today ? he.tasks.dueToday : he.tasks.due(formatDate(task.due_on))}
              </span>
            )
          ) : null}
          {!done && entry.selectedOn < today ? (
            <span className="text-amber-800">
              {t.selectedOn(formatShortDate(entry.selectedOn))}
            </span>
          ) : null}
        </p>
        <FormMessage message={result?.error} />
      </div>
      {!done ? (
        <div className="flex shrink-0 items-center">
          <Link
            href={`/focus?item=${entry.itemId}`}
            aria-label={t.focusLabel(task.title)}
            className={ROW_ACTION}
          >
            <FocusIcon className="size-5" />
            <span className="hidden sm:inline">{t.focus}</span>
          </Link>
          <button
            type="button"
            aria-label={t.postponeLabel(task.title)}
            disabled={pending}
            className={ROW_ACTION}
            onClick={() =>
              startTransition(async () => setResult(await postponeToTomorrow(task.id)))
            }
          >
            <PostponeIcon className="size-5" />
            <span className="hidden sm:inline">{t.postpone}</span>
          </button>
        </div>
      ) : null}
      <TaskEditDialog
        task={task}
        today={today}
        weekStart={weekStart}
        open={editing}
        onClose={() => setEditing(false)}
      />
    </li>
  );
}
