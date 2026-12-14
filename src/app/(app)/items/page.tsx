import { he } from "@/lib/i18n/he";
import { ItemsView } from "@/features/items";

export const metadata = { title: he.items.title };

export default function ItemsPage() {
  return <ItemsView />;
}
