import type { Metadata } from "next";
import { he } from "@/lib/i18n/he";
import { getItemDetail, getItemName, ItemDetailView, ItemNotFound } from "@/features/items";

/** The tab shows the item's name (17א). */
export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getItemName(id)) ?? he.items.title };
}

export default async function ItemPage({ params }: PageProps<"/items/[id]">) {
  const { id } = await params;
  const detail = await getItemDetail(id);
  return detail ? <ItemDetailView detail={detail} /> : <ItemNotFound />;
}
