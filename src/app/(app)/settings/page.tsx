import { connection } from "next/server";
import { he } from "@/lib/i18n/he";
import { requireProfile } from "@/features/auth";
import { SETTINGS_GROUPS, SettingsView } from "@/features/settings";
import { getMyTemplates } from "@/features/templates";

export const metadata = { title: he.settings.title };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ section?: string }>;
}) {
  const [profile, templates, params] = await Promise.all([
    requireProfile(),
    getMyTemplates(),
    searchParams,
  ]);
  await connection();
  const group = SETTINGS_GROUPS.find((g) => g === params.section) ?? null;
  return <SettingsView profile={profile} now={new Date()} templates={templates} group={group} />;
}
