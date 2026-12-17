import { he } from "@/lib/i18n/he";
import {
  CalendarIcon,
  FocusIcon,
  HabitsIcon,
  ItemsIcon,
  RankingIcon,
  CeoIcon,
  SparkleIcon,
  ReportsIcon,
  ReviewIcon,
  TodayIcon,
  HelpIcon,
  SettingsIcon,
} from "@/components/ui/icons";

export const NAV_ITEMS = [
  { href: "/today", label: he.nav.today, Icon: TodayIcon },
  { href: "/items", label: he.nav.items, Icon: ItemsIcon },
  { href: "/reports", label: he.nav.reports, Icon: ReportsIcon },
] as const;

/**
 * The mobile bottom bar (17ו): היום · יומן · [+] · פריטים · עוד. "עוד" opens a sheet with
 * every other screen (MORE_ITEMS), each with an icon and a word.
 */
export const BOTTOM_ITEMS = {
  start: [
    { href: "/today", label: he.nav.today, Icon: TodayIcon },
    { href: "/calendar", label: he.schedule.nav, Icon: CalendarIcon },
  ],
  end: [{ href: "/items", label: he.nav.itemsBottom, Icon: ItemsIcon }],
} as const;

export const MORE_ITEMS = [
  { href: "/ceo", label: he.nav.ceo, Icon: CeoIcon },
  { href: "/planner", label: he.nav.planner, Icon: CalendarIcon },
  { href: "/assistant", label: he.nav.assistant, Icon: SparkleIcon },
  { href: "/focus", label: he.focus.link, Icon: FocusIcon },
  { href: "/habits", label: he.habits.nav, Icon: HabitsIcon },
  { href: "/reports", label: he.nav.reports, Icon: ReportsIcon },
  { href: "/review", label: he.nav.review, Icon: ReviewIcon },
  { href: "/ranking", label: he.nav.ranking, Icon: RankingIcon },
  { href: "/help", label: he.nav.help, Icon: HelpIcon },
  { href: "/settings", label: he.nav.settings, Icon: SettingsIcon },
] as const;

/** The screen's name for the mobile top bar. */
export function screenTitle(pathname: string): string {
  const all = [...NAV_ITEMS, ...BOTTOM_ITEMS.start, ...MORE_ITEMS];
  return all.find((i) => isActive(pathname, i.href))?.label ?? he.app.name;
}

/**
 * Extra screens in the desktop side menu. `mobile`: also an icon in the mobile top bar (only four
 * fit a 320px screen); the others are reached from "Today".
 */
export const SIDE_EXTRA_ITEMS = [
  { href: "/calendar", label: he.schedule.nav, Icon: CalendarIcon, mobile: true },
  { href: "/ceo", label: he.nav.ceo, Icon: CeoIcon, mobile: false },
  { href: "/planner", label: he.nav.planner, Icon: CalendarIcon, mobile: false },
  { href: "/assistant", label: he.nav.assistant, Icon: SparkleIcon, mobile: false },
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
