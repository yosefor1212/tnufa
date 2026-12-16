"use client";

import Form from "next/form";
import Link from "next/link";
import type { ChangeEvent } from "react";
import { he } from "@/lib/i18n/he";
import { buttonClasses } from "@/components/ui";
import { SearchIcon } from "@/components/ui/icons";
import { ITEM_STAGES, ITEM_TYPES } from "../filters";
import type { ItemFilters } from "../types";

const field = "flex min-w-0 flex-col gap-1 text-sm font-medium text-muted";
const control =
  "min-h-11 min-w-0 rounded-xl border border-line bg-white px-3 text-base text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

/** Search + filters, kept in the URL so they survive refresh and can be shared. */
export function ItemsToolbar({
  filters,
  hasFilters,
  tags,
}: {
  filters: ItemFilters;
  hasFilters: boolean;
  /** Every tag in the list (12ג); the filter shows only when there are some. */
  tags: string[];
}) {
  const submit = (e: ChangeEvent<HTMLSelectElement>) => e.currentTarget.form?.requestSubmit();
  const f = he.items.filters;

  return (
    <Form action="/items" replace className="mb-5 space-y-3" role="search">
      {filters.archive ? <input type="hidden" name="view" value="archive" /> : null}
      <div className="relative">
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
      {/* Three across on most screens, six only where each still fits its whole label (17א) */}
      <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6">
        <label className={field}>
          <span>{f.type}</span>
          <select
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
      {hasFilters ? (
        <Link
          href={filters.archive ? "/items?view=archive" : "/items"}
          className={buttonClasses("ghost", "text-sm")}
        >
          {f.clear}
        </Link>
      ) : null}
    </Form>
  );
}
