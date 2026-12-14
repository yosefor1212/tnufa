import { he } from "@/lib/i18n/he";
import { ItemsIcon, ReportsIcon, TodayIcon } from "@/components/ui/icons";

export const NAV_ITEMS = [
  { href: "/today", label: he.nav.today, Icon: TodayIcon },
  { href: "/items", label: he.nav.items, Icon: ItemsIcon },
  { href: "/reports", label: he.nav.reports, Icon: ReportsIcon },
] as const;

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
