import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { LogoMark } from "@/components/ui";
import { SettingsIcon } from "@/components/ui/icons";
import { SIDE_EXTRA_ITEMS } from "./nav-items";

const iconLink = "text-ink hover:bg-surface flex size-11 items-center justify-center rounded-full";

/** Mobile header: logo, the extra screens (ranking, weekly review, help) as icons, and settings. */
export function MobileTopBar() {
  return (
    <header className="border-line sticky top-0 z-20 flex items-center justify-between border-b bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden print:hidden">
      <Link
        href="/today"
        className="text-brand-700 flex min-h-12 items-center gap-2 text-lg font-bold"
      >
        <LogoMark height={24} />
        {he.app.name}
      </Link>
      <nav aria-label={he.nav.moreLabel} className="flex items-center">
        {/* "review" is already in the bottom bar ("שבוע"): four icons fit a 320px screen */}
        {SIDE_EXTRA_ITEMS.filter((i) => i.href !== "/review").map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            data-tour={href.slice(1)}
            aria-label={label}
            className={iconLink}
          >
            <Icon />
          </Link>
        ))}
        <Link href="/settings" data-tour="profile" aria-label={he.nav.profile} className={iconLink}>
          <SettingsIcon />
        </Link>
      </nav>
    </header>
  );
}
