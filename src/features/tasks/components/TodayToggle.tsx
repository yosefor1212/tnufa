"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { Button, FormMessage } from "@/components/ui";
import { addToToday } from "../actions";
import type { TaskActionResult } from "../types";

/** "Add to today" for one task, or a note that it's already there. */
export function AddToTodayButton({ taskId, inToday }: { taskId: string; inToday: boolean }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<TaskActionResult>();
  if (inToday) return <p className="text-brand-800 text-sm">✓ {he.tasks.inToday}</p>;
  return (
    <div>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => startTransition(async () => setResult(await addToToday([taskId])))}
      >
        {he.tasks.addToToday}
      </Button>
      <FormMessage message={result?.error} />
    </div>
  );
}
