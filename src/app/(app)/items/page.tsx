import { he } from "@/lib/i18n/he";
import { ItemsView, listItems, parseItemFilters } from "@/features/items";

export const metadata = { title: he.items.title };

export default async function ItemsPage({ searchParams }: PageProps<"/items">) {
  const filters = parseItemFilters(await searchParams);
  const entries = await listItems(filters.archive);
  return <ItemsView entries={entries} filters={filters} />;
}
