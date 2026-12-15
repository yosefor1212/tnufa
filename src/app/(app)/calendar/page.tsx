import { he } from "@/lib/i18n/he";
import { ScheduleView, getScheduleData } from "@/features/schedule";

export const metadata = { title: he.schedule.title };

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const data = await getScheduleData(await searchParams);
  return <ScheduleView data={data} />;
}
