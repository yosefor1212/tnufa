"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { CheckButton, FormMessage } from "@/components/ui";
import { setTaskDone } from "@/features/tasks";

/** Marks the habit's open occurrence done; the next one is created, and the streak grows. */
export function HabitCheck({ taskId, title }: { taskId: string; title: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <CheckButton
        checked={false}
        disabled={pending}
        label={he.tasks.complete(title)}
        onClick={() =>
          startTransition(async () => {
            const result = await setTaskDone(taskId, true);
            if (result?.error) setError(result.error);
            else router.refresh();
          })
        }
      />
      <FormMessage message={error} />
    </div>
  );
}
