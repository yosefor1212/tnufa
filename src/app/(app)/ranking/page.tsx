import { he } from "@/lib/i18n/he";
import { RankingView, listItems } from "@/features/items";

export const metadata = { title: he.ranking.title };

export default async function RankingPage() {
  const entries = await listItems(false);
  return <RankingView entries={entries} />;
}
