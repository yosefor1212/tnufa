import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader } from "@/components/ui";

export function ItemsView() {
  return (
    <>
      <PageHeader title={he.items.title} />
      <EmptyState title={he.items.emptyTitle} body={he.items.emptyBody} />
    </>
  );
}
