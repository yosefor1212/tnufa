import { he } from "@/lib/i18n/he";
import { TodayView, getTodayData } from "@/features/today";
import { getCurrentFocus } from "@/features/review";
import { rollMissedOccurrences } from "@/features/tasks";
import { TodayHabits, getHabits } from "@/features/habits";

export const metadata = { title: he.today.title };

export default async function TodayPage({
  searchParams,
}: {
  searchParams: Promise<{ planned?: string; order?: string }>;
}) {
  await rollMissedOccurrences();
  const [data, focus, habits, params] = await Promise.all([
    getTodayData(),
    getCurrentFocus(),
    getHabits(),
    searchParams,
  ]);
  const planned = /^\d{1,3}$/.test(params.planned ?? "") ? Number(params.planned) : null;
  return (
    <TodayView
      data={data}
      focus={focus}
      planned={planned}
      manual={params.order === "manual"}
      habits={<TodayHabits data={habits} />}
    />
  );
}
