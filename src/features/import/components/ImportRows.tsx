"use client";

import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import type { Draft, DraftState } from "../parse";

const t = he.import;

/** The preview: one row per task in the file, with its fate, editable name and date, and an include box. */
export function ImportRows({
  drafts,
  states,
  excluded,
  onChange,
  onToggle,
}: {
  drafts: Draft[];
  states: DraftState[];
  excluded: ReadonlySet<number>;
  onChange: (index: number, patch: Partial<Draft>) => void;
  onToggle: (index: number) => void;
}) {
  const field =
    "border-line min-h-11 min-w-0 rounded-xl border bg-white px-3 text-base text-ink focus:border-brand-600 focus:outline-none";
  return (
    <ul className="space-y-2" aria-label={t.previewTitle}>
      {drafts.map((d, i) => {
        const off = excluded.has(i);
        const state = off ? "excluded" : states[i];
        const skipped = state !== "new";
        return (
          <li
            key={d.line}
            className={cn(
              "border-line space-y-2 rounded-2xl border bg-white p-3",
              skipped && "bg-surface",
            )}
          >
            <div className="flex items-center gap-2">
              <label className="flex size-11 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  checked={!off}
                  onChange={() => onToggle(i)}
                  aria-label={t.row.include(d.title)}
                  className="accent-brand-700 size-5"
                />
              </label>
              <span className="text-muted text-sm">{t.row.line(d.line)}</span>
              <span
                className={cn(
                  "ms-auto rounded-full px-3 py-1 text-sm",
                  state === "new" ? "bg-wash text-ink font-semibold" : "text-muted",
                  state === "invalid" && "text-late font-semibold",
                )}
              >
                {t.state[state]}
                {state === "new" && d.urgency ? ` · ${t.urgency[d.urgency]}` : ""}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={d.title}
                maxLength={200}
                aria-label={`${t.row.title} (${t.row.line(d.line)})`}
                onChange={(e) => onChange(i, { title: e.currentTarget.value })}
                className={cn(field, "min-w-[12rem] flex-1")}
              />
              <input
                type="date"
                value={d.due}
                aria-label={`${t.row.due} (${t.row.line(d.line)})`}
                onChange={(e) => onChange(i, { due: e.currentTarget.value, problem: null })}
                className={field}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
