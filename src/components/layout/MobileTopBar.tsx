import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { LogoMark } from "@/components/ui";
import { SettingsIcon } from "@/components/ui/icons";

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
      <Link
        href="/settings"
        aria-label={he.nav.profile}
        className="text-ink hover:bg-surface flex size-11 items-center justify-center rounded-full"
      >
        <SettingsIcon />
      </Link>
    </header>
  );
}
