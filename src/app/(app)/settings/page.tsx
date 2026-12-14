import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { SettingsView } from "@/features/settings";

export const metadata = { title: he.settings.title };

export default async function SettingsPage() {
  return <SettingsView profile={await requireProfile()} />;
}
