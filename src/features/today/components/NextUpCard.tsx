"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { shortTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage, buttonClasses } from "@/components/ui";
import { ClockIcon, FocusIcon } from "@/components/ui/icons";
import { TaskEditDialog, UrgencyChip, setTaskDone } from "@/features/tasks";
import type { NextUp } from "../next-up";
import { LateBadge } from "./LateBadge";

/**
 * "הבא בתור" (17ג), at the top of Today: the next task, when it starts, its item and length,
 * with "start focus" and "mark done" right there.
 */
export function NextUpCard({
  next,
  today,
  weekStart,
}: {
  next: NextUp;
  today: string;
  weekStart: number;
}) {
  const [editing, setEditing] = useState(false);
  const n = he.today.design.nextUp;
  const { task, itemId, itemName } = next.entry;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const when =
    next.startsIn === null
      ? null
      : next.startsIn === 0
        ? n.now
        : `${n.in(next.startsIn)} (${n.at(shortTime(task.scheduled_at!))})`;

  return (
    <section
      aria-labelledby="next-up-title"
      className="border-brand-100 mb-4 rounded-3xl border-2 bg-white p-4 shadow-sm print:hidden"
    >
      <h2 id="next-up-title" className="text-brand-800 text-sm font-semibold">
        {n.title}
      </h2>
      <p className="text-ink mt-1 text-lg font-bold break-words">{task.title}</p>
      <p className="text-muted mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {next.lateBy !== null ? <LateBadge minutes={next.lateBy} /> : null}
        {when ? (
          <span className="text-ink inline-flex items-center gap-1 font-medium">
            <ClockIcon className="size-4" />
            {when}
          </span>
        ) : null}
        {task.urgency ? <UrgencyChip urgency={task.urgency} /> : null}
        <Link
          href={`/items/${itemId}`}
          className="hover:text-brand-700 inline-flex min-h-11 items-center underline underline-offset-2"
        >
          {itemName}
        </Link>
        {task.duration_min ? <span>{he.planning.duration.minutes(task.duration_min)}</span> : null}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link
          href={`/focus?item=${itemId}`}
          aria-label={n.focusLabel(task.title)}
          className={buttonClasses("primary")}
        >
          <FocusIcon className="size-5" />
          {n.focus}
        </Link>
        <Button
          variant="secondary"
          aria-label={n.doneLabel(task.title)}
          disabled={pending}
          onClick={() =>
            startTransition(async () => setError((await setTaskDone(task.id, true))?.error))
          }
        >
          ✓ {n.done}
        </Button>
        {next.lateBy !== null ? (
          <Button
            variant="secondary"
            aria-label={he.today.rescheduleLabel(task.title)}
            onClick={() => {
              setEditing(true);
              // straight to the hour field (the title takes the focus first)
              setTimeout(
                () =>
                  document
                    .querySelector<HTMLInputElement>('dialog[open] input[name="scheduled_at"]')
                    ?.focus(),
                60,
              );
            }}
          >
            <ClockIcon className="size-5" />
            {he.today.reschedule}
          </Button>
        ) : null}
      </div>
      <FormMessage message={error} />
      <TaskEditDialog
        task={task}
        today={today}
        weekStart={weekStart}
        open={editing}
        onClose={() => setEditing(false)}
      />
    </section>
  );
}
