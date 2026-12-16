"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { addToToday } from "@/features/tasks";
import type { PickerTask } from "../types";

/** Open tasks past their due date that aren't on my list: add one (or all) to today. */
export function OverdueTasks({ tasks }: { tasks: PickerTask[] }) {
  const t = he.today;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  if (!tasks.length) return null;
  const add = (ids: string[]) =>
    startTransition(async () => setError((await addToToday(ids))?.error));

  return (
    <section
      aria-label={t.overdueTitle(tasks.length)}
      className="mb-6 rounded-2xl border border-red-100 bg-red-50/60 px-4 py-3 print:hidden"
      aria-busy={pending}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-red-900">{t.overdueTitle(tasks.length)}</h2>
        {tasks.length > 1 ? (
          <Button
            variant="secondary"
            className="text-sm"
            disabled={pending}
            onClick={() => add(tasks.map((x) => x.id))}
          >
            {t.overdueAddAll}
          </Button>
        ) : null}
      </div>
      <p className="text-sm text-red-900/80">{t.overdueBody}</p>
      <ul className="mt-2">
        {tasks.slice(0, 8).map((task) => (
          <li key={task.id} className="flex items-center justify-between gap-2 py-1">
            <span className="min-w-0">
              <span className="block break-words">{task.title}</span>
              <span className="text-muted flex flex-wrap gap-x-3 text-sm">
                <Link
                  href={`/items/${task.itemId}`}
                  className="text-ink inline-flex min-h-11 items-center underline-offset-2 hover:underline"
                >
                  {task.itemName}
                </Link>
                <span className="text-red-700">
                  {he.tasks.overdue(formatDate(task.dueOn ?? ""))}
                </span>
              </span>
            </span>
            <Button
              variant="ghost"
              className="shrink-0 text-sm"
              aria-label={t.overdueAddLabel(task.title)}
              disabled={pending}
              onClick={() => add([task.id])}
            >
              {t.add}
            </Button>
          </li>
        ))}
      </ul>
      <FormMessage message={error} />
    </section>
  );
}
