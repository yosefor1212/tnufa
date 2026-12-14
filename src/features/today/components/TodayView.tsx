import { formatLongDate, todayIn } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader } from "@/components/ui";
import type { ProfileRow } from "@/types/database";

export function TodayView({ profile }: { profile: ProfileRow }) {
  const today = todayIn(profile.timezone);
  return (
    <>
      <PageHeader title={he.today.title} subtitle={formatLongDate(today)} />
      <EmptyState title={he.today.emptyTitle} body={he.today.emptyBody} />
    </>
  );
}
