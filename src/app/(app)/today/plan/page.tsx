import { he } from "@/lib/i18n/he";
import { PageHeader } from "@/components/ui";
import { DayPlanner, getPlanData } from "@/features/today";

export const metadata = { title: he.planning.planner.title };

export default async function PlanDayPage() {
  const data = await getPlanData();
  return (
    <>
      <PageHeader title={he.planning.planner.title} />
      <DayPlanner data={data} />
    </>
  );
}
