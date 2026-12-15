import Link from "next/link";
import { trialDaysLeft } from "@/lib/billing/consent";
import { formatDate, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card, PageHeader } from "@/components/ui";
import { SignOutButton } from "@/features/auth";
import { MarketingSettings } from "@/features/billing";
import { CalendarFeedSection } from "@/features/calendar";
import { DataExportSection } from "@/features/export";
import { InstallAppCard } from "@/features/pwa";
import { PushSettings } from "@/features/push";
import { MyTemplates, type MyTemplate } from "@/features/templates";
import type { ProfileRow } from "@/types/database";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { ProfileForm } from "./ProfileForm";

export function SettingsView({
  profile,
  now,
  templates,
}: {
  profile: ProfileRow;
  now: Date;
  /** Null before migration 0028: the card stays hidden. */
  templates: MyTemplate[] | null;
}) {
  // Before migration 0020 the marketing columns are missing: the section stays hidden.
  const hasMarketing = typeof profile.marketing_email === "boolean";
  const trialUntil =
    profile.trial_ends_at && trialDaysLeft(profile.trial_ends_at, now) !== null
      ? formatDate(toLocalDate(profile.trial_ends_at, profile.timezone))
      : null;
  return (
    <>
      <PageHeader title={he.settings.title} actions={<SignOutButton />} />
      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-lg font-semibold">{he.settings.profileSection}</h2>
          <ProfileForm profile={profile} />
        </Card>
        {hasMarketing && (
          <Card>
            <h2 className="mb-2 text-lg font-semibold">{he.billing.marketing.section}</h2>
            <MarketingSettings
              phone={profile.phone ?? null}
              email={profile.marketing_email === true}
              whatsapp={profile.marketing_whatsapp === true}
              sms={profile.marketing_sms === true}
              trialUntil={trialUntil}
            />
          </Card>
        )}
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.billing.subscription.settingsSection}</h2>
          <p className="text-muted">{he.billing.subscription.settingsIntro}</p>
          <Link
            href="/subscription"
            className="text-brand-700 inline-flex min-h-11 items-center font-medium underline-offset-2 hover:underline"
          >
            {he.billing.subscription.settingsLink}
          </Link>
        </Card>
        {templates ? (
          <Card>
            <h2 className="mb-2 text-lg font-semibold">{he.templates.mineTitle}</h2>
            <MyTemplates templates={templates} />
          </Card>
        ) : null}
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.export.settingsSection}</h2>
          <DataExportSection />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.pwa.section}</h2>
          <InstallAppCard />
        </Card>
        <Card>
          <h2 className="mb-2 text-lg font-semibold">{he.calendarFeed.section}</h2>
          <CalendarFeedSection />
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
