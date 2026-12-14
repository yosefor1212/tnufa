import type { Metadata } from "next";
import { he } from "@/lib/i18n/he";
import { getItemDetail, ItemDetailView, ItemNotFound } from "@/features/items";

export const metadata: Metadata = { title: he.items.title };

export default async function ItemPage({ params }: PageProps<"/items/[id]">) {
  const { id } = await params;
  const detail = await getItemDetail(id);
  return detail ? <ItemDetailView detail={detail} /> : <ItemNotFound />;
}
