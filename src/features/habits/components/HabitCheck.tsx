"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage, cn } from "@/components/ui";
import { setTaskDone } from "@/features/tasks";

function useMarkDone(taskId: string | null) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mark = () =>
    taskId &&
    startTransition(async () => {
      const result = await setTaskDone(taskId, true);
      if (result?.error) setError(result.error);
      else router.refresh();
    });
  return { pending, error, mark };
}

/** Marks the habit's open occurrence done; the next one is created, and the streak grows. */
export function HabitCheck({ taskId, title }: { taskId: string; title: string }) {
  const { pending, error, mark } = useMarkDone(taskId);
  return (
    <div>
      <CheckButton
        checked={false}
        disabled={pending}
        label={he.tasks.complete(title)}
        onClick={mark}
      />
      <FormMessage message={error} />
    </div>
  );
}

/**
 * 17ז: a habit done several times a day, or a weekly target: dots for the period ("היום 1/3",
 * "השבוע 2/3") and "+1", which marks the open occurrence done. The words carry it; the dots repeat it.
 */
export function HabitPlusOne({
  taskId,
  title,
  count,
  target,
  week,
}: {
  taskId: string | null;
  title: string;
  count: number;
  target: number;
  week: boolean;
}) {
  const h = he.habits;
  const { pending, error, mark } = useMarkDone(taskId);
  const text = week ? h.progressWeek(count, target) : h.progressToday(count, target);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: target }, (_, i) => (
          <span
            key={i}
            className={cn(
              "size-3 rounded-full border",
              i < count ? "bg-brand-700 border-brand-700" : "border-muted",
            )}
          />
        ))}
      </span>
      <span className="font-semibold" data-testid="habit-progress">
        {text}
      </span>
      {taskId && count < target ? (
        <button
          type="button"
          disabled={pending}
          aria-label={h.plusOneLabel(title, count, target, week)}
          onClick={mark}
          className="bg-brand-700 hover:bg-brand-800 min-h-11 min-w-14 rounded-full px-4 text-lg font-bold text-white disabled:opacity-60"
        >
          {h.plusOne}
        </button>
      ) : null}
      <FormMessage message={error} />
    </div>
  );
}
