import { he } from "@/lib/i18n/he";
import { TodayView, getTodayData } from "@/features/today";
import { getCurrentFocus } from "@/features/review";

export const metadata = { title: he.today.title };

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ planned?: string }>;
}) {
  const [data, focus, params] = await Promise.all([
    getTodayData(),
    getCurrentFocus(),
    searchParams,
  ]);
  const planned = /^\d{1,3}$/.test(params.planned ?? "") ? Number(params.planned) : null;
  return <TodayView data={data} focus={focus} planned={planned} />;
}
