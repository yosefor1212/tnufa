import type { Metadata } from "next";
import { he } from "@/lib/i18n/he";
import { getItemDetail, getItemName, ItemDetailView, ItemNotFound } from "@/features/items";

/** The tab shows the item's name (17א). */
export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: (await getItemName(id)) ?? he.items.title };
}

export default async function ItemPage({ params, searchParams }: PageProps<"/items/[id]">) {
  const { id } = await params;
  const detail = await getItemDetail(id);
  // 17ז: "לבדוק עכשיו" in the ranking opens "בדיקת כדאיות" (?check=1)
  const query = await searchParams;
  const checkNow = query.check === "1";
  const assignee = typeof query.assignee === "string" ? query.assignee : null;
  return detail ? (
    <ItemDetailView detail={detail} checkNow={checkNow} assignee={assignee} />
  ) : (
    <ItemNotFound />
  );
}
