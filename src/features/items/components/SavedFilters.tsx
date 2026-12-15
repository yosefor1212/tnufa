"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { he } from "@/lib/i18n/he";
import {
  Button,
  FormErrors,
  FormMessage,
  SubmitButton,
  TextField,
  cn,
  useFormAction,
} from "@/components/ui";
import { deleteFilter, saveFilter } from "../saved-filter-actions";
import type { SavedFilter } from "../saved-filters";

/** Saved filters of the items list (12ג): one tap to apply, save the current one under a name. */
export function SavedFilters({
  saved,
  query,
  canSave,
}: {
  saved: SavedFilter[];
  /** The current filters as a URL query (empty = no filter). */
  query: string;
  canSave: boolean;
}) {
  const s = he.items.saved;
  const { state, pending, onSubmit, ref } = useFormAction(saveFilter.bind(null, query));
  // The form closes after a successful save: it stays open while the result is the one it opened with.
  const [opened, setOpened] = useState<{ at: typeof state } | null>(null);
  const open = opened !== null && (state === opened.at || !state?.success);
  const [removing, startRemove] = useTransition();
  const [removeError, setRemoveError] = useState<string>();

  if (!saved.length && !canSave) return null;
  return (
    <section aria-labelledby="saved-filters-title" className="mb-5 space-y-2">
      <h2 id="saved-filters-title" className="text-muted text-sm font-medium">
        {s.title}
      </h2>
      {saved.length ? (
        <ul className="flex flex-wrap gap-2">
          {saved.map((f) => {
            const current = f.query === query;
            return (
              <li
                key={f.id}
                className={cn(
                  "flex items-center rounded-full border",
                  current ? "border-brand-700 bg-brand-50" : "border-line bg-white",
                )}
              >
                <Link
                  href={f.query ? `/items?${f.query}` : "/items"}
                  aria-current={current ? "true" : undefined}
                  className="flex min-h-11 items-center ps-4 pe-2 font-medium"
                >
                  {f.name}
                </Link>
                <button
                  type="button"
                  aria-label={s.removeLabel(f.name)}
                  disabled={removing}
                  onClick={() =>
                    startRemove(async () => setRemoveError((await deleteFilter(f.id)).error))
                  }
                  className="text-muted hover:text-ink flex size-11 items-center justify-center rounded-full"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <FormMessage message={removeError} />
      {canSave ? (
        open ? (
          <form
            ref={ref}
            onSubmit={onSubmit}
            noValidate
            className="bg-surface space-y-3 rounded-2xl p-3"
          >
            <FormErrors result={state} />
            <TextField
              id="filter-name"
              label={s.nameLabel}
              placeholder={s.namePlaceholder}
              maxLength={40}
              required
              autoFocus
              error={state?.fieldErrors?.["filter-name"]}
            />
            <div className="flex gap-2">
              <SubmitButton pending={pending}>{s.save}</SubmitButton>
              <Button variant="secondary" onClick={() => setOpened(null)}>
                {he.common.cancel}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <Button variant="secondary" onClick={() => setOpened({ at: state })}>
              {s.save}
            </Button>
            <FormMessage message={state?.success} tone="success" />
          </>
        )
      ) : null}
    </section>
  );
}
