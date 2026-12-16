"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui/cn";
import { BOTTOM_ITEMS, isActive } from "./nav-items";
import { MoreSheet } from "./MoreSheet";

const ITEM = "flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs";

/** Mobile navigation pinned to the bottom (iPhone safe area), with the quick-add "+" in the middle. */
export function BottomNav({ center }: { center?: ReactNode }) {
  return <BottomNavView pathname={usePathname()} center={center} />;
}

/** `pathname` null = nothing highlighted (prerender fallback). */
export function BottomNavView({
  pathname,
  center,
}: {
  pathname: string | null;
  center?: ReactNode;
}) {
  const link = ({
    href,
    label,
    Icon,
  }: {
    href: string;
    label: string;
    Icon: ComponentType<SVGProps<SVGSVGElement>>;
  }) => {
    const active = isActive(pathname ?? "", href);
    return (
      <li key={href}>
        <Link
          href={href}
          data-tour={href.slice(1)}
          aria-current={active ? "page" : undefined}
          className={cn(ITEM, active ? "text-brand-800 font-semibold" : "text-muted")}
        >
          <span
            className={cn(
              "flex h-7 w-12 items-center justify-center rounded-full",
              active && "bg-brand-100",
            )}
          >
            <Icon width={22} height={22} />
          </span>
          {label}
        </Link>
      </li>
    );
  };
  return (
    <nav
      aria-label={he.nav.mainLabel}
      data-bottom-nav
      className="border-line fixed inset-x-0 bottom-0 z-30 border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="grid grid-cols-5 items-center">
        {BOTTOM_ITEMS.start.map(link)}
        <li className="flex justify-center">{center}</li>
        {BOTTOM_ITEMS.end.map(link)}
        <li>
          <MoreSheet pathname={pathname} className={ITEM} />
        </li>
      </ul>
    </nav>
  );
}
