import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import { SignOutButton } from "@/features/auth";
import { DataExportSection } from "@/features/export";
import { InstallAppCard } from "@/features/pwa";
import { PushSettings } from "@/features/push";
import type { ProfileRow } from "@/types/database";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { ProfileForm } from "./ProfileForm";

export function SettingsView({ profile }: { profile: ProfileRow }) {
  return (
    <>
      <PageHeader title={he.settings.title} actions={<SignOutButton />} />
      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">{he.settings.profileSection}</h2>
          <ProfileForm profile={profile} />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.export.settingsSection}</h2>
          <DataExportSection />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.pwa.section}</h2>
          <InstallAppCard />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.push.section}</h2>
          <PushSettings morning={profile.push_morning} overdue={profile.push_overdue} />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.settings.helpSection}</h2>
          <ul className="space-y-1">
            <li>
              <Link
                href="/help"
                className="text-brand-700 inline-flex min-h-11 items-center underline-offset-2 hover:underline"
              >
                {he.settings.helpLink}
              </Link>
            </li>
            <li>
              <Link
                href="/settings?welcome=1"
                className="text-brand-700 inline-flex min-h-11 items-center underline-offset-2 hover:underline"
              >
                {he.help.showWelcome}
              </Link>
            </li>
            <li>
              <Link
                href="/today?tour=1"
                className="text-brand-700 inline-flex min-h-11 items-center underline-offset-2 hover:underline"
              >
                {he.help.startTour}
              </Link>
            </li>
          </ul>
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.settings.legalSection}</h2>
          <ul className="space-y-1">
            <li>
              <Link className="text-brand-700 underline" href="/legal/privacy">
                {he.legal.privacyTitle}
              </Link>
            </li>
            <li>
              <Link className="text-brand-700 underline" href="/legal/terms">
                {he.legal.termsTitle}
              </Link>
            </li>
          </ul>
        </Card>
        <Card className="border-red-200">
          <h2 className="mb-2 text-lg font-semibold text-red-800">{he.settings.dangerSection}</h2>
          <p className="text-muted mb-4">{he.settings.dangerIntro}</p>
          <DeleteAccountForm />
        </Card>
      </div>
    </>
  );
}
