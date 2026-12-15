import { he } from "@/lib/i18n/he";
import { StageBoard, listItems } from "@/features/items";

export const metadata = { title: he.board.title };

export default async function BoardPage() {
  const entries = await listItems(false);
  return <StageBoard entries={entries} />;
}
