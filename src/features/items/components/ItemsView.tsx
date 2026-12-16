import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { buttonClasses, EmptyState, Explain, PageHeader } from "@/components/ui";
import { applyItemFilters, filtersToQuery, hasActiveFilters } from "../filters";
import type { SavedFilter } from "../saved-filters";
import { allTags } from "../tags";
import { isActiveItem } from "../parking";
import type { ItemFilters, ItemListEntry } from "../types";
import { ItemCard } from "./ItemCard";
import { ItemsToolbar } from "./ItemsToolbar";
import { NewItemForm, type NewItemTemplate } from "./NewItemForm";
import { SavedFilters } from "./SavedFilters";

export function ItemsView({
  entries,
  filters,
  activeLimit,
  savedFilters,
  templates = [],
}: {
  entries: ItemListEntry[];
  filters: ItemFilters;
  /** The user's active-items limit (settings). */
  activeLimit: number;
  /** Null before migration 0027 (no saved filters yet). */
  savedFilters: SavedFilter[] | null;
  /** Template choices for a new item (12ה). */
  templates?: NewItemTemplate[];
}) {
  const matching = applyItemFilters(entries, filters);
  // The archive shows everything; the main list keeps parked items in their own section.
  const visible = filters.archive ? matching : matching.filter((e) => !e.item.parked);
  const parked = filters.archive ? [] : matching.filter((e) => e.item.parked);
  const activeCount = entries.filter(
    (e) => (e.role === "owner" || e.role === "editor") && isActiveItem(e.item),
  ).length;
  const filtered = hasActiveFilters(filters);
  const archiveToggle = (
    <div className="flex flex-wrap gap-2">
      {filters.archive ? null : (
        <>
          <Link href="/items/board" className={buttonClasses("secondary")}>
            {he.board.link}
          </Link>
          <Link href="/ranking" className={buttonClasses("secondary")}>
            {he.ranking.link}
          </Link>
        </>
      )}
      <Link
        href={filters.archive ? "/items" : "/items?view=archive"}
        className={buttonClasses("secondary")}
      >
        {filters.archive ? he.items.showMain : he.items.showArchive}
      </Link>
    </div>
  );

  return (
    <>
      <PageHeader
        accent="idea"
        title={filters.archive ? `${he.items.title} · ${he.items.archiveTitle}` : he.items.title}
        actions={archiveToggle}
        explain={<Explain term="item" />}
      />
      {!filters.archive && entries.length > 0 ? (
        <div className="mb-5" data-tour="items-new">
          <NewItemForm templates={templates} />
        </div>
      ) : null}
      <div data-tour="items-body">
        {entries.length > 0 ? (
          <div data-tour="items-toolbar">
            <ItemsToolbar
              filters={filters}
              hasFilters={filtered}
              tags={allTags(entries.map((e) => e.item.tags))}
            />
          </div>
        ) : null}
        {savedFilters && entries.length > 0 ? (
          <SavedFilters
            saved={savedFilters}
            query={filtersToQuery(filters)}
            canSave={filtered || filters.sort === "score"}
          />
        ) : null}
        {!filters.archive && activeCount > activeLimit ? (
          <p className="mb-4 rounded-xl bg-amber-50 px-3 py-2 text-amber-900">
            {he.parking.overLimit(activeCount, activeLimit)}
          </p>
        ) : null}

        <div data-tour="items-list">
          {visible.length > 0 || parked.length > 0 ? (
            <>
              {visible.length > 0 ? (
                <ul className="space-y-3">
                  {visible.map((entry) => (
                    <ItemCard key={entry.item.id} entry={entry} />
                  ))}
                </ul>
              ) : null}
              {parked.length > 0 ? (
                <section aria-labelledby="parking-title" className="mt-8">
                  <div className="flex items-center gap-1">
                    <h2 id="parking-title" className="text-lg font-semibold">
                      {he.parking.title} ({parked.length})
                    </h2>
                    <Explain term="waiting" />
                  </div>
                  <p className="text-muted mb-3 text-sm">{he.parking.intro}</p>
                  <ul className="space-y-3" aria-label={he.parking.title}>
                    {parked.map((entry) => (
                      <ItemCard key={entry.item.id} entry={entry} />
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          ) : filtered ? (
            <EmptyState
              title={he.items.noResultsTitle}
              body={he.items.noResultsBody}
              action={
                <Link href="/items" className={buttonClasses("secondary")}>
                  {he.items.noResultsAction}
                </Link>
              }
            />
          ) : filters.archive ? (
            <EmptyState
              title={he.items.archiveEmptyTitle}
              body={he.items.archiveEmptyBody}
              action={
                <Link href="/items" className={buttonClasses("secondary")}>
                  {he.items.archiveEmptyAction}
                </Link>
              }
            />
          ) : (
            <EmptyState
              title={he.items.emptyTitle}
              body={he.items.emptyBody}
              action={
                <div data-tour="items-new">
                  <NewItemForm templates={templates} />
                </div>
              }
            />
          )}
        </div>
      </div>
    </>
  );
}
