"use client";

import Form from "next/form";
import Link from "next/link";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { he } from "@/lib/i18n/he";
import { buttonClasses } from "@/components/ui";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { ITEM_STAGES, ITEM_TYPES, filtersToQuery } from "../filters";
import type { ItemFilters } from "../types";

const field = "flex min-w-0 flex-col gap-1 text-sm font-medium text-muted";
const control =
  "min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

/** The active filters as chips (18): label and the query without that one filter. */
function activeChips(filters: ItemFilters): { key: string; label: string; href: string }[] {
  const f = he.items.filters;
  const without = (patch: Partial<ItemFilters>) => {
    const q = filtersToQuery({ ...filters, ...patch });
    return q ? `/items?${q}` : "/items";
  };
  const chips: { key: string; label: string; href: string }[] = [];
  if (filters.type)
    chips.push({
      key: "type",
      label: `${f.type}: ${he.items.types[filters.type]}`,
      href: without({ type: null }),
    });
  if (filters.stage)
    chips.push({
      key: "stage",
      label: `${f.stage}: ${he.items.stages[filters.stage]}`,
      href: without({ stage: null }),
    });
  if (filters.status)
    chips.push({
      key: "status",
      label: filters.status === "active" ? f.activeOnly : f.pausedOnly,
      href: without({ status: null }),
    });
  if (filters.ownership)
    chips.push({
      key: "own",
      label: filters.ownership === "shared" ? f.sharedOnly : f.personalOnly,
      href: without({ ownership: null }),
    });
  if (filters.tag)
    chips.push({ key: "tag", label: `#${filters.tag}`, href: without({ tag: null }) });
  if (filters.sort === "score")
    chips.push({ key: "sort", label: f.sortScoreShort, href: without({ sort: "recent" }) });
  return chips;
}

/**
 * Search + filters, kept in the URL so they survive refresh and can be shared. 18: on a phone the
 * filters are ONE button, "סינון ומיון", that opens a bottom sheet; under the search only the
 * active filters show, as chips you can remove. On a wide screen the filters stay inline.
 */
export function ItemsToolbar({
  filters,
  hasFilters,
  tags,
  extra,
}: {
  filters: ItemFilters;
  hasFilters: boolean;
  /** Every tag in the list (12ג); the filter shows only when there are some. */
  tags: string[];
  /** Shown at the bottom of the filter sheet (saved filters). */
  extra?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const submit = (e: ChangeEvent<HTMLSelectElement>) => {
    setOpen(false);
    e.currentTarget.form?.requestSubmit();
  };
  const f = he.items.filters;
  const chips = activeChips(filters);

  useEffect(() => {
    if (!open) return;
    sheetRef.current?.querySelector<HTMLElement>("select")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="mb-5 space-y-3">
      <Form id="items-filters" action="/items" replace className="space-y-3" role="search">
        {filters.archive ? <input type="hidden" name="view" value="archive" /> : null}
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <SearchIcon
              className="text-muted pointer-events-none absolute top-1/2 right-3 -translate-y-1/2"
              width={20}
              height={20}
            />
            <input
              type="search"
              name="q"
              defaultValue={filters.q}
              placeholder={he.items.search}
              aria-label={he.items.search}
              className={`${control} w-full pr-10`}
            />
          </div>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className={buttonClasses("secondary", "shrink-0 md:hidden")}
          >
            {f.sheetButton}
            {chips.length ? (
              <span className="bg-ink rounded-full px-2 text-sm text-white">{chips.length}</span>
            ) : null}
          </button>
        </div>
      </Form>

      {chips.length ? (
        <ul className="flex flex-wrap gap-2 md:hidden" aria-label={f.active}>
          {chips.map((c) => (
            <li key={c.key}>
              <Link
                href={c.href}
                aria-label={`${f.remove}: ${c.label}`}
                className="bg-wash text-ink inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-sm"
              >
                {c.label}
                <CloseIcon width={16} height={16} aria-hidden="true" />
              </Link>
            </li>
          ))}
          {hasFilters ? (
            <li>
              <Link
                href={filters.archive ? "/items?view=archive" : "/items"}
                aria-label={f.clear}
                data-icon-ok="a small x: clears the filters"
                className="text-muted hover:text-ink inline-flex size-11 items-center justify-center rounded-full"
              >
                <CloseIcon width={18} height={18} aria-hidden="true" />
              </Link>
            </li>
          ) : null}
        </ul>
      ) : null}

      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
          onClick={() => setOpen(false)}
        />
      ) : null}
      <div
        ref={sheetRef}
        role="group"
        aria-label={f.sheetButton}
        className={
          open
            ? "fixed inset-x-0 bottom-0 z-50 max-h-[85vh] space-y-3 overflow-y-auto rounded-t-3xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl md:static md:z-auto md:max-h-none md:rounded-none md:bg-transparent md:p-0 md:shadow-none"
            : "max-md:hidden"
        }
      >
        <div className="flex items-center justify-between md:hidden">
          <h2 className="text-lg font-semibold">{f.sheetButton}</h2>
          <button type="button" onClick={() => setOpen(false)} className={buttonClasses("ghost")}>
            {he.common.close}
          </button>
        </div>
        {/* Three across on most screens, six only where each still fits its whole label (17א) */}
        <div className="grid grid-cols-1 gap-2 md:grid-cols-3 2xl:grid-cols-6">
          <label className={field}>
            <span>{f.type}</span>
            <select
              form="items-filters"
              name="type"
              defaultValue={filters.type ?? ""}
              onChange={submit}
              aria-label={f.type}
              className={control}
            >
              <option value="">{f.all}</option>
              {ITEM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {he.items.types[t]}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            <span>{f.stage}</span>
            <select
              form="items-filters"
              name="stage"
              defaultValue={filters.stage ?? ""}
              onChange={submit}
              aria-label={f.stage}
              className={control}
            >
              <option value="">{f.all}</option>
              {ITEM_STAGES.map((s) => (
                <option key={s} value={s}>
                  {he.items.stages[s]}
                </option>
              ))}
            </select>
          </label>
          <label className={field}>
            <span>{f.status}</span>
            <select
              form="items-filters"
              name="status"
              defaultValue={filters.status ?? ""}
              onChange={submit}
              aria-label={f.status}
              className={control}
            >
              <option value="">{f.all}</option>
              <option value="active">{f.activeOnly}</option>
              <option value="paused">{f.pausedOnly}</option>
            </select>
          </label>
          <label className={field}>
            <span>{f.ownership}</span>
            <select
              form="items-filters"
              name="own"
              defaultValue={filters.ownership ?? ""}
              onChange={submit}
              aria-label={f.ownership}
              className={control}
            >
              <option value="">{f.all}</option>
              <option value="personal">{f.personalOnly}</option>
              <option value="shared">{f.sharedOnly}</option>
            </select>
          </label>
          <label className={field}>
            <span>{f.sort}</span>
            <select
              form="items-filters"
              name="sort"
              defaultValue={filters.sort === "score" ? "score" : ""}
              onChange={submit}
              aria-label={f.sort}
              className={control}
            >
              <option value="">{f.sortRecentShort}</option>
              <option value="score">{f.sortScoreShort}</option>
            </select>
          </label>
          {tags.length || filters.tag ? (
            <label className={field}>
              <span>{f.tag}</span>
              <select
                form="items-filters"
                name="tag"
                defaultValue={filters.tag ?? ""}
                onChange={submit}
                aria-label={f.tag}
                className={control}
              >
                <option value="">{f.all}</option>
                {(filters.tag && !tags.includes(filters.tag) ? [filters.tag, ...tags] : tags).map(
                  (t) => (
                    <option key={t} value={t}>
                      #{t}
                    </option>
                  ),
                )}
              </select>
            </label>
          ) : null}
        </div>
        {extra}
      </div>
      {hasFilters ? (
        <Link
          href={filters.archive ? "/items?view=archive" : "/items"}
          className={buttonClasses("ghost", "text-sm max-md:hidden")}
        >
          {f.clear}
        </Link>
      ) : null}
    </div>
  );
}
