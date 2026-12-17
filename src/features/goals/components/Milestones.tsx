"use client";

import { useState, useTransition } from "react";
import { formatDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { FormMessage } from "@/components/ui";
import { setMilestone } from "../actions";
import type { MilestoneView } from "@/lib/planning";

const m = he.stage2.milestones;

/** The six milestones of a business in order: a check for "reached" and an optional planned date. */
export function Milestones({
  itemId,
  views,
  canEdit,
}: {
  itemId: string;
  views: MilestoneView[];
  canEdit: boolean;
}) {
  const [message, setMessage] = useState<string>();
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const [pending, startTransition] = useTransition();
  const done = views.filter((v) => v.doneOn).length;
  const run = (kind: string, patch: Parameters<typeof setMilestone>[2]) =>
    startTransition(async () => {
      const error = (await setMilestone(itemId, kind, patch))?.error;
      setMessage(error);
      if (error) setLocal({});
    });

  return (
    <div className="space-y-2">
      <p className="text-muted text-sm">
        {m.hint} <span className="text-ink font-medium">{m.progress(done, views.length)}</span>
      </p>
      <ol aria-label={m.section}>
        {views.map((v) => {
          const name = m.kinds[v.kind];
          return (
            <li
              key={v.kind}
              className="border-line flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-1 last:border-b-0"
            >
              <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5"
                  checked={local[v.kind] ?? Boolean(v.doneOn)}
                  disabled={!canEdit || pending}
                  onChange={(e) => {
                    const done = e.currentTarget.checked;
                    setLocal((l) => ({ ...l, [v.kind]: done }));
                    run(v.kind, { done });
                  }}
                />
                <span className={v.doneOn ? "text-muted" : "font-medium"}>{name}</span>
              </label>
              {v.doneOn ? (
                <span className="text-muted text-sm">{m.doneOn(formatDate(v.doneOn))}</span>
              ) : canEdit ? (
                <input
                  type="date"
                  aria-label={m.dueLabel(name)}
                  value={v.dueOn ?? ""}
                  disabled={pending}
                  onChange={(e) => run(v.kind, { dueOn: e.currentTarget.value || null })}
                  className="border-line min-h-11 rounded-xl border bg-white px-3 text-base"
                />
              ) : v.dueOn ? (
                <span className={v.overdue ? "text-late text-sm" : "text-muted text-sm"}>
                  {formatDate(v.dueOn)}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      <FormMessage message={message} />
    </div>
  );
}
