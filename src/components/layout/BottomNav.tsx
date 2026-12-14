"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui/cn";
import { NAV_ITEMS, isActive } from "./nav-items";

/** Mobile navigation pinned to the bottom, respecting the iPhone safe area. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label={he.nav.mainLabel}
      className="border-line fixed inset-x-0 bottom-0 z-30 border-t bg-white pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="grid grid-cols-3">
        {NAV_ITEMS.map(({ href, label, Icon }) => {
          const active = isActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs",
                  active ? "text-brand-700 font-semibold" : "text-muted",
                )}
              >
                <Icon />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
