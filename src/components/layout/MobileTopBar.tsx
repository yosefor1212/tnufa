"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { LogoMark } from "@/components/ui/Logo";
import { screenTitle } from "./nav-items";

/**
 * Mobile header (17ו): only the logo and the screen's name. Every screen is in the bottom bar
 * or in its "עוד" sheet, each with a word.
 */
export function MobileTopBar() {
  return <MobileTopBarView pathname={usePathname()} />;
}

export function MobileTopBarView({ pathname }: { pathname: string | null }) {
  const title = pathname ? screenTitle(pathname) : "";
  return (
    <header className="border-line sticky top-0 z-20 flex min-h-12 items-center gap-3 border-b bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden print:hidden">
      <Link
        href="/today"
        className="text-brand-700 flex min-h-11 items-center gap-2 text-lg font-bold"
      >
        <LogoMark height={24} />
        {he.app.name}
      </Link>
      {title && title !== he.app.name ? (
        <p className="text-muted min-w-0 truncate border-s ps-3 font-medium">{title}</p>
      ) : null}
    </header>
  );
}
