import { connection } from "next/server";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { SettingsView } from "@/features/settings";
import { getMyTemplates } from "@/features/templates";

export const metadata = { title: he.settings.title };

export default async function SettingsPage() {
  const [profile, templates] = await Promise.all([requireProfile(), getMyTemplates()]);
  await connection();
  return <SettingsView profile={profile} now={new Date()} templates={templates} />;
}
