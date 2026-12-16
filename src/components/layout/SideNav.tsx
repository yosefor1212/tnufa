"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui/cn";
import { LogoMark } from "@/components/ui";
import { SettingsIcon } from "@/components/ui/icons";
import { NAV_ITEMS, SIDE_EXTRA_ITEMS, isActive } from "./nav-items";

type Props = { userName: ReactNode; footer?: ReactNode; action?: ReactNode };

/** Desktop navigation, on the right side (RTL). */
export function SideNav(props: Props) {
  return <SideNavView {...props} pathname={usePathname()} />;
}

/** The menu itself; `pathname` null = nothing highlighted (prerender fallback). */
export function SideNavView({
  userName,
  footer,
  action,
  pathname,
}: Props & { pathname: string | null }) {
  const link = (active: boolean) =>
    cn(
      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-base",
      active ? "bg-brand-50 font-semibold text-brand-800" : "text-ink hover:bg-surface",
    );

  return (
    <aside className="border-line sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-l bg-white p-4 md:flex print:hidden">
      <Link
        href="/today"
        className="text-brand-700 mb-6 flex min-h-11 items-center gap-2 px-3 text-xl font-bold"
      >
        <LogoMark height={28} />
        {he.app.name}
      </Link>
      {action ? (
        <div className="mb-4" data-tour="quick-add">
          {action}
        </div>
      ) : null}
      <nav aria-label={he.nav.mainLabel} className="flex flex-col gap-1">
        {[...NAV_ITEMS, ...SIDE_EXTRA_ITEMS].map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={href}
            data-tour={href.slice(1)}
            className={link(isActive(pathname ?? "", href))}
            aria-current={isActive(pathname ?? "", href) ? "page" : undefined}
          >
            <Icon />
            {label}
          </Link>
        ))}
      </nav>
      <div className="mt-auto space-y-2">
        {footer}
        <Link
          href="/settings"
          data-tour="profile"
          className={link(isActive(pathname ?? "", "/settings"))}
        >
          <SettingsIcon />
          <span className="truncate">{userName}</span>
        </Link>
      </div>
    </aside>
  );
}
