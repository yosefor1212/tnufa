import { he } from "@/lib/i18n/he";
import {
  CalendarIcon,
  ItemsIcon,
  RankingIcon,
  ReportsIcon,
  ReviewIcon,
  TodayIcon,
  HelpIcon,
} from "@/components/ui/icons";

export const NAV_ITEMS = [
  { href: "/today", label: he.nav.today, Icon: TodayIcon },
  { href: "/items", label: he.nav.items, Icon: ItemsIcon },
  { href: "/reports", label: he.nav.reports, Icon: ReportsIcon },
] as const;

/** The mobile bottom bar: two on each side of the round "+" in the middle. */
export const BOTTOM_ITEMS = {
  start: [
    { href: "/today", label: he.nav.today, Icon: TodayIcon },
    { href: "/items", label: he.nav.itemsShort, Icon: ItemsIcon },
  ],
  end: [
    { href: "/reports", label: he.nav.reports, Icon: ReportsIcon },
    { href: "/review", label: he.nav.week, Icon: ReviewIcon },
  ],
} as const;

/** Extra screens in the desktop side menu (on mobile they're reached from the screens above). */
export const SIDE_EXTRA_ITEMS = [
  { href: "/calendar", label: he.schedule.nav, Icon: CalendarIcon },
  { href: "/ranking", label: he.nav.ranking, Icon: RankingIcon },
  { href: "/review", label: he.nav.review, Icon: ReviewIcon },
  { href: "/help", label: he.nav.help, Icon: HelpIcon },
] as const;

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
