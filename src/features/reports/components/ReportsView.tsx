import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader } from "@/components/ui";

export function ReportsView() {
  return (
    <>
      <PageHeader title={he.reports.title} />
      <EmptyState title={he.reports.emptyTitle} body={he.reports.emptyBody} />
    </>
  );
}
