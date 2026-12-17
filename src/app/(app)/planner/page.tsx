import { he } from "@/lib/i18n/he";
import { PlannerView, getPlannerData } from "@/features/planner";

export const metadata = { title: he.stage2.planner.title };

export default async function PlannerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <PlannerView data={await getPlannerData(await searchParams)} />;
}
