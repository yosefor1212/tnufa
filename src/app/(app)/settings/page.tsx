import { connection } from "next/server";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { SettingsView } from "@/features/settings";

export const metadata = { title: he.settings.title };

export default async function SettingsPage() {
  const profile = await requireProfile();
  await connection();
  return <SettingsView profile={profile} now={new Date()} />;
}
