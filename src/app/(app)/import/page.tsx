import { he } from "@/lib/i18n/he";
import { ImportView } from "@/features/import";
import { listItems } from "@/features/items";

export const metadata = { title: he.import.title };

export default async function ImportPage() {
  const entries = await listItems(false);
  const items = entries
    .filter((e) => e.role === "owner" || e.role === "editor")
    .map((e) => ({ id: e.item.id, name: e.item.name }));
  return <ImportView items={items} />;
}
