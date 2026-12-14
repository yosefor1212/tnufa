import { he } from "@/lib/i18n/he";
import { ReportsView } from "@/features/reports";

export const metadata = { title: he.reports.title };

export default function ReportsPage() {
  return <ReportsView />;
}
