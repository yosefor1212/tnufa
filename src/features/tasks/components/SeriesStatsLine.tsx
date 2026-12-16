import { he } from "@/lib/i18n/he";
import type { SeriesStats } from "@/lib/planning";

/** Stage 1 part 2: "בוצעו 5 מתוך 7 (71%) · לא בוצעו 2 · נדחו 1" for a recurring series. */
export function SeriesStatsLine({ stats }: { stats?: SeriesStats | null }) {
  if (!stats) return null;
  const r = he.planning.recurrence;
  return (
    <p className="text-muted text-sm" data-series-stats>
      <span className="text-ink font-medium">{r.statsTitle}: </span>
      {r.stats({
        done: stats.done,
        due: stats.done + stats.notDone,
        percent: stats.percent,
        notDone: stats.notDone,
        postponed: stats.postponed,
      })}
    </p>
  );
}
