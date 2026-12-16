import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { PageHeader, cn } from "@/components/ui";
import { SignOutButton } from "@/features/auth";
import type { MyTemplate } from "@/features/templates";
import type { ProfileRow } from "@/types/database";
import { SETTINGS_GROUPS, SettingsGroupBody, type SettingsGroup } from "./SettingsGroups";

export { SETTINGS_GROUPS, type SettingsGroup };

/**
 * Settings (17ז) in groups. On a phone: the list of groups, and a group is a screen of its own
 * (?section=), with a way back. On a computer: the list is a side menu next to the open group.
 */
export function SettingsView({
  profile,
  now,
  templates,
  group,
}: {
  profile: ProfileRow;
  now: Date;
  /** Null before migration 0028: the card stays hidden. */
  templates: MyTemplate[] | null;
  /** The open group; none = the list (on a computer: the first group). */
  group: SettingsGroup | null;
}) {
  const t = he.settings;
  const open = group ?? "account";
  return (
    <>
      <PageHeader title={t.title} actions={<SignOutButton />} />
      <div className="space-y-6">
        <nav
          data-tour="settings-groups"
          aria-label={t.groupsLabel}
          className={cn(group && "max-md:hidden")}
        >
          <ul className="border-line divide-line divide-y overflow-hidden rounded-3xl border bg-white md:flex md:flex-wrap md:gap-2 md:divide-y-0 md:overflow-visible md:rounded-none md:border-0 md:bg-transparent">
            {SETTINGS_GROUPS.map((g) => {
              const current = g === open;
              return (
                <li key={g}>
                  <Link
                    href={`/settings?section=${g}`}
                    aria-current={g === group ? "page" : undefined}
                    className={cn(
                      "hover:bg-surface md:border-line flex min-h-14 items-center gap-3 px-4 py-2 md:min-h-11 md:rounded-full md:border md:bg-white md:py-1",
                      current &&
                        "md:bg-brand-900 md:border-brand-900 md:hover:bg-brand-900 md:text-white",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{t.groups[g].title}</span>
                      <span className="text-muted block text-sm md:hidden">{t.groups[g].hint}</span>
                    </span>
                    <span aria-hidden="true" className="text-muted text-xl md:hidden">
                      ‹
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <section
          aria-labelledby="settings-group-title"
          className={cn("space-y-6", !group && "max-md:hidden")}
        >
          {group ? (
            <Link
              href="/settings"
              className="text-brand-700 inline-flex min-h-11 items-center font-medium md:hidden"
            >
              {t.backToGroups}
            </Link>
          ) : null}
          <h2 id="settings-group-title" className="text-xl font-bold max-md:mt-0">
            {t.groups[open].title}
          </h2>
          <SettingsGroupBody group={open} profile={profile} now={now} templates={templates} />
        </section>
      </div>
    </>
  );
}
