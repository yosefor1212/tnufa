"use client";

import { he } from "@/lib/i18n/he";
import { TASK_KINDS } from "@/lib/planning";
import type { TaskKind } from "@/types/database";

/** משימה / פגישה / תזכורת (11b), as chips with words. */
export function KindField({ initial = "task" }: { initial?: TaskKind }) {
  const k = he.planning.kind;
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{k.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {TASK_KINDS.map((kind) => (
          <label
            key={kind}
            className="border-line has-[:checked]:bg-brand-900 has-[:focus-visible]:outline-brand-700 flex min-h-11 cursor-pointer items-center gap-1 rounded-full border px-4 font-medium has-[:checked]:text-white has-[:focus-visible]:outline-2"
          >
            <input
              type="radio"
              name="kind"
              value={kind}
              defaultChecked={kind === initial}
              className="sr-only"
            />
            {k.symbol[kind] ? <span aria-hidden="true">{k.symbol[kind]}</span> : null}
            {k[kind]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
