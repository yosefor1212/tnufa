"use client";

import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import { taskStateOf, type TaskState } from "@/lib/planning";
import { Button, FormMessage, showToast } from "@/components/ui";
import type { TaskRow } from "@/types/database";
import { setTaskDependencies, setTaskState } from "../state-actions";
import type { TaskActionResult } from "../types";

const s = he.stage2.states;
const d = he.stage2.deps;
const CHOICES: Exclude<TaskState, "done" | "cancelled">[] = ["todo", "doing", "waiting"];

export type DependencyChoice = { id: string; title: string };

/**
 * Stage 2 part 1: the task's state (to do / in progress / waiting + why), cancelling or reopening,
 * and what it depends on. Each part saves by itself, like the assignee choice.
 */
export function TaskStatePanel({
  task,
  siblings = null,
  dependsOn = [],
  onChanged,
}: {
  task: TaskRow;
  /** The item's other open tasks this one may depend on (item page only). */
  siblings?: DependencyChoice[] | null;
  dependsOn?: string[];
  onChanged?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<TaskActionResult>();
  const current = taskStateOf(task);
  const [state, setState] = useState<TaskState>(current);
  const [reason, setReason] = useState<string>(task.waiting_reason ?? "answer");
  const [note, setNote] = useState(task.waiting_note ?? "");
  const [picked, setPicked] = useState<string[]>(dependsOn);

  const run = (fn: () => Promise<TaskActionResult>, after?: () => void) =>
    startTransition(async () => {
      const r = await fn();
      setResult(r);
      if (!r?.error) {
        if (r?.success) showToast(r.success);
        after?.();
      }
    });

  if (task.status === "done") return null;

  if (current === "cancelled") {
    return (
      <section className="border-line space-y-2 rounded-2xl border p-3" aria-label={s.title}>
        <p className="text-sm font-medium">
          {s.title}: {s.cancelled}
        </p>
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => run(() => setTaskState(task.id, "todo"), onChanged)}
        >
          {s.reopen}
        </Button>
        <FormMessage message={result?.error} />
      </section>
    );
  }

  const fd = () => {
    const f = new FormData();
    f.set("waiting_reason", reason);
    f.set("waiting_note", note);
    return f;
  };

  return (
    <section className="border-line space-y-3 rounded-2xl border p-3" aria-label={s.title}>
      <label className="block space-y-1">
        <span className="text-sm font-medium">{s.title}</span>
        <select
          value={state}
          onChange={(e) => setState(e.currentTarget.value as TaskState)}
          className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
        >
          {CHOICES.map((c) => (
            <option key={c} value={c}>
              {s[c]}
            </option>
          ))}
        </select>
      </label>
      {state === "waiting" ? (
        <>
          <label className="block space-y-1">
            <span className="text-sm font-medium">{s.reasonLabel}</span>
            <select
              value={reason}
              onChange={(e) => setReason(e.currentTarget.value)}
              className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
            >
              {(["answer", "partner", "blocked"] as const).map((r) => (
                <option key={r} value={r}>
                  {s.reasons[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-medium">{s.noteLabel}</span>
            <input
              type="text"
              value={note}
              maxLength={300}
              placeholder={s.noteHint}
              onChange={(e) => setNote(e.currentTarget.value)}
              className="border-line block min-h-11 w-full rounded-xl border bg-white px-3 text-base"
            />
          </label>
        </>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={pending || state === "done"}
          onClick={() => run(() => setTaskState(task.id, state as "todo", fd()), onChanged)}
        >
          {s.save}
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => run(() => setTaskState(task.id, "cancelled"), onChanged)}
        >
          {s.cancelTask}
        </Button>
      </div>
      <p className="text-muted text-sm">{s.cancelHint}</p>

      {siblings ? (
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium">{d.title}</legend>
          {siblings.length ? (
            <>
              <p className="text-muted text-sm">{d.hint}</p>
              {siblings.map((t) => (
                <label key={t.id} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={picked.includes(t.id)}
                    onChange={(e) =>
                      setPicked((p) =>
                        e.currentTarget.checked ? [...p, t.id] : p.filter((x) => x !== t.id),
                      )
                    }
                  />
                  <span className="break-words">{t.title}</span>
                </label>
              ))}
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => run(() => setTaskDependencies(task.id, picked), onChanged)}
              >
                {d.save}
              </Button>
            </>
          ) : (
            <p className="text-muted text-sm">{d.none}</p>
          )}
        </fieldset>
      ) : null}
      <FormMessage message={result?.error} />
    </section>
  );
}
