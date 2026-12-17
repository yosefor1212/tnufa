import Link from "next/link";
import type { ReactNode } from "react";
import { trialDaysLeft } from "@/lib/billing/consent";
import { formatDate, toLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { Card } from "@/components/ui";
import { MarketingSettings } from "@/features/billing";
import { CalendarFeedSection } from "@/features/calendar";
import { DataExportSection } from "@/features/export";
import { FeedbackForm } from "@/features/feedback";
import { InstallAppCard } from "@/features/pwa";
import { PushSettings } from "@/features/push";
import { ShareAppButton } from "@/features/referral";
import { MyTemplates, type MyTemplate } from "@/features/templates";
import type { ProfileRow } from "@/types/database";
import { DeleteAccountForm } from "./DeleteAccountForm";
import { OpenA11yButton } from "./OpenA11yButton";
import { AccountForm, WeeklyEmailForm, WorkForm, WorkHoursForm } from "./ProfileForm";

export const SETTINGS_GROUPS = [
  "account",
  "notifications",
  "calendar",
  "subscription",
  "accessibility",
  "data",
  "help",
] as const;
export type SettingsGroup = (typeof SETTINGS_GROUPS)[number];

const LINK =
  "text-ink inline-flex min-h-11 items-center font-medium underline-offset-2 hover:underline";

function Section({
  title,
  children,
  danger = false,
}: {
  title: string;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <Card className={danger ? "border-late/30" : undefined}>
      <h3
        className={danger ? "text-late mb-2 text-lg font-semibold" : "mb-3 text-lg font-semibold"}
      >
        {title}
      </h3>
      {children}
    </Card>
  );
}

function Links({ links }: { links: { href: string; label: string }[] }) {
  return (
    <ul className="space-y-1">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className={LINK}>
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One settings group's cards (17ז). */
export function SettingsGroupBody({
  group,
  profile,
  now,
  templates,
}: {
  group: SettingsGroup;
  profile: ProfileRow;
  now: Date;
  templates: MyTemplate[] | null;
}) {
  const t = he.settings;
  switch (group) {
    case "account":
      return (
        <>
          <Section title={t.profileSection}>
            <AccountForm profile={profile} />
          </Section>
          <Section title={t.workSection}>
            <WorkForm profile={profile} />
          </Section>
        </>
      );
    case "notifications": {
      // Before migration 0020 the marketing columns are missing: the card stays hidden.
      const hasMarketing = typeof profile.marketing_email === "boolean";
      const trialUntil =
        profile.trial_ends_at && trialDaysLeft(profile.trial_ends_at, now) !== null
          ? formatDate(toLocalDate(profile.trial_ends_at, profile.timezone))
          : null;
      return (
        <>
          <Section title={he.push.section}>
            <PushSettings morning={profile.push_morning} overdue={profile.push_overdue} />
          </Section>
          <Section title={t.weeklyEmailSection}>
            <WeeklyEmailForm profile={profile} />
          </Section>
          {hasMarketing ? (
            <Section title={he.billing.marketing.section}>
              <MarketingSettings
                phone={profile.phone ?? null}
                email={profile.marketing_email === true}
                whatsapp={profile.marketing_whatsapp === true}
                sms={profile.marketing_sms === true}
                trialUntil={trialUntil}
              />
            </Section>
          ) : null}
        </>
      );
    }
    case "calendar":
      return (
        <>
          <Section title={he.planning.workHours.section}>
            <WorkHoursForm profile={profile} />
          </Section>
          <Section title={he.calendarFeed.section}>
            <CalendarFeedSection />
          </Section>
        </>
      );
    case "subscription":
      return (
        <Section title={he.billing.subscription.settingsSection}>
          <p className="text-muted">{he.billing.subscription.settingsIntro}</p>
          <Link href="/subscription" className={LINK}>
            {he.billing.subscription.settingsLink}
          </Link>
        </Section>
      );
    case "accessibility":
      return (
        <Section title={t.groups.accessibility.title}>
          <p className="text-muted mb-3">{t.a11yIntro}</p>
          <OpenA11yButton />
          <Links links={[{ href: "/legal/accessibility", label: t.a11yStatement }]} />
        </Section>
      );
    case "data":
      return (
        <>
          <Section title={he.export.settingsSection}>
            <DataExportSection />
          </Section>
          {templates ? (
            <Section title={he.templates.mineTitle}>
              <MyTemplates templates={templates} />
            </Section>
          ) : null}
          <Section title={t.dangerSection} danger>
            <p className="text-muted mb-4">{t.dangerIntro}</p>
            <DeleteAccountForm />
          </Section>
        </>
      );
    case "help":
      return (
        <>
          <Section title={he.shareApp.title}>
            <p className="text-muted mb-3">{he.shareApp.settingsIntro}</p>
            <ShareAppButton />
          </Section>
          <Section title={t.helpSection}>
            <Links
              links={[
                { href: "/help", label: t.helpLink },
                { href: "/settings?section=help&welcome=1", label: he.help.showWelcome },
                { href: "/today?tour=1", label: he.help.startTour },
              ]}
            />
          </Section>
          <Section title={he.feedback.section}>
            <FeedbackForm />
          </Section>
          <Section title={he.pwa.section}>
            <InstallAppCard />
          </Section>
          <Section title={t.legalSection}>
            <Links
              links={[
                { href: "/legal/privacy", label: he.legal.privacyTitle },
                { href: "/legal/terms", label: he.legal.termsTitle },
                { href: "/legal/accessibility", label: t.a11yStatement },
              ]}
            />
          </Section>
        </>
      );
  }
}
