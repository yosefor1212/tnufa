import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { TodayView } from "@/features/today";

export const metadata = { title: he.today.title };

export default async function TodayPage() {
  return <TodayView profile={await requireProfile()} />;
}
