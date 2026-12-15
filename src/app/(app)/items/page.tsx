import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { getTemplateOptions } from "@/features/templates";
import { ItemsView, getMySavedFilters, listItems, parseItemFilters } from "@/features/items";

export const metadata = { title: he.items.title };

export default async function ItemsPage({ searchParams }: PageProps<"/items">) {
  const filters = parseItemFilters(await searchParams);
  const [entries, profile, savedFilters, templates] = await Promise.all([
    listItems(filters.archive),
    requireProfile(),
    getMySavedFilters(),
    getTemplateOptions(),
  ]);
  return (
    <ItemsView
      entries={entries}
      filters={filters}
      activeLimit={profile.active_limit}
      savedFilters={savedFilters}
      templates={templates}
    />
  );
}
