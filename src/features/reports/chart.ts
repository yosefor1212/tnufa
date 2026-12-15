/**
 * The bar chart above the report's numbers (17ג), pure: completed tasks per day in a week or a
 * month, per month in a year. A single day has no chart.
 */
import {
  addDays,
  formatShortDate,
  formatWeekdayShort,
  periodRange,
  toLocalDate,
  type LocalDate,
  type Period,
} from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { CompletedTask } from "./types";

export type ChartBar = {
  key: string;
  /** Short label under the bar ("א'", "12", "ינו'"). */
  short: string;
  /** Full label for the table and screen readers ("ראשון 13.12"). */
  label: string;
  count: number;
};

export function reportBars(
  tasks: Pick<CompletedTask, "completedAt">[],
  period: Period,
  anchor: LocalDate,
  weekStart: number,
  timeZone: string,
): ChartBar[] | null {
  if (period === "day") return null;
  const { start, end } = periodRange(period, anchor, weekStart);
  const days = tasks.map((t) => toLocalDate(t.completedAt, timeZone));
  if (period === "year") {
    const year = start.slice(0, 4);
    return he.reports.chart.months.map((name, i) => {
      const key = `${year}-${String(i + 1).padStart(2, "0")}`;
      return {
        key,
        short: he.reports.chart.monthsShort[i]!,
        label: name,
        count: days.filter((d) => d.startsWith(key)).length,
      };
    });
  }
  const bars: ChartBar[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const weekday = formatWeekdayShort(d);
    bars.push({
      key: d,
      short: period === "week" ? weekday : String(Number(d.slice(8))),
      label: `${weekday} ${formatShortDate(d)}`,
      count: days.filter((x) => x === d).length,
    });
  }
  return bars;
}
