import { he } from "@/lib/i18n/he";
import { ReportsView, getReport } from "@/features/reports";

export const metadata = { title: he.reports.title };

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  return <ReportsView data={await getReport(await searchParams)} />;
}
