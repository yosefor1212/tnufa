import { he } from "@/lib/i18n/he";
import { ItemOrderView, listItems } from "@/features/items";

export const metadata = { title: he.stage1.order.title };

export default async function ItemOrderPage() {
  const entries = await listItems(false);
  return <ItemOrderView entries={entries} />;
}
