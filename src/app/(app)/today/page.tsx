import { he } from "@/lib/i18n/he";
import { TodayView, getTodayData } from "@/features/today";

export const metadata = { title: he.today.title };

export default async function TodayPage() {
  return <TodayView data={await getTodayData()} />;
}
