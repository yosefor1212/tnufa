import { he } from "@/lib/i18n/he";
import {
  CalendarIcon,
  FocusIcon,
  HabitsIcon,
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

/**
 * Extra screens in the desktop side menu. `mobile`: also an icon in the mobile top bar (only four
 * fit a 320px screen); the others are reached from "Today".
 */
export const SIDE_EXTRA_ITEMS = [
  { href: "/calendar", label: he.schedule.nav, Icon: CalendarIcon, mobile: true },
  { href: "/focus", label: he.focus.link, Icon: FocusIcon, mobile: false },
  { href: "/habits", label: he.habits.nav, Icon: HabitsIcon, mobile: false },
  { href: "/ranking", label: he.nav.ranking, Icon: RankingIcon, mobile: true },
  // "review" is in the mobile bottom bar ("שבוע")
  { href: "/review", label: he.nav.review, Icon: ReviewIcon, mobile: false },
  { href: "/help", label: he.nav.help, Icon: HelpIcon, mobile: true },
] as const;

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
