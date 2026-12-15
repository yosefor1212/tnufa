"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { formatDate, formatShortDate, isOverdue } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, CheckButton, FormMessage, cn } from "@/components/ui";
import { TaskMeta, URGENCY_TONE, removeFromToday, setTaskDone } from "@/features/tasks";
import type { TodayEntry } from "../types";

type Result = { error?: string } | undefined;

/** One row of the today list: complete toggle, task, item name, and "remove from today". */
export function TodayTaskRow({ entry, today }: { entry: TodayEntry; today: string }) {
  const { task } = entry;
  const [pending, startTransition] = useTransition();
  const [done, setDoneOptimistic] = useOptimistic(task.status === "done");
  const [result, setResult] = useState<Result>();

  return (
    <li
      className={cn(
        "flex items-start gap-1 rounded-2xl border px-2 py-1",
        done ? "border-brand-100 bg-brand-50" : "border-line bg-white shadow-sm",
      )}
      aria-busy={pending}
    >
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
      <div className="min-w-0 flex-1 py-2">
        <p className={cn("break-words", done ? "text-brand-900 line-through" : "font-medium")}>
          {task.title}
        </p>
        {!done ? <TaskMeta task={task} today={today} /> : null}
        <p className="text-muted flex flex-wrap gap-x-3 text-sm">
          <Link
            href={`/items/${entry.itemId}`}
            className="hover:text-brand-700 underline-offset-2 hover:underline"
          >
            {entry.itemName}
          </Link>
          {entry.assigneeName ? <span>{he.today.assignee(entry.assigneeName)}</span> : null}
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
              {he.today.selectedOn(formatShortDate(entry.selectedOn))}
            </span>
          ) : null}
        </p>
        <FormMessage message={result?.error} />
      </div>
      <Button
        variant="ghost"
        className="text-muted px-3 text-sm print:hidden"
        aria-label={he.today.removeLabel(task.title)}
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await removeFromToday(task.id)))}
      >
        {he.today.remove}
      </Button>
    </li>
  );
}
