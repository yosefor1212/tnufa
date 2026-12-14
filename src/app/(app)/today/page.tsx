import { he } from "@/lib/i18n/he";
import { TodayView, getTodayData } from "@/features/today";
import { getCurrentFocus } from "@/features/review";

export const metadata = { title: he.today.title };

export default async function TodayPage() {
  const [data, focus] = await Promise.all([getTodayData(), getCurrentFocus()]);
  return <TodayView data={data} focus={focus} />;
}
