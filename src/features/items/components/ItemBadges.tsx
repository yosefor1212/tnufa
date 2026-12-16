import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { UsersIcon } from "@/components/ui/icons";
import type { ItemRow } from "@/types/database";

const pill = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm";

const STAGE_COLORS: Record<ItemRow["stage"], string> = {
  idea: "bg-slate-100 text-slate-700",
  validating: "bg-amber-50 text-amber-800",
  building: "bg-sky-50 text-sky-800",
  active: "bg-brand-50 text-brand-800",
};

export function ItemBadges({
  item,
  isShared,
  stuckDays,
  withTypeAndStage = true,
}: {
  item: ItemRow;
  isShared: boolean;
  /** Set when the item is stuck: the user's threshold, for the tooltip. */
  stuckDays?: number | null;
  /** 17ז: the item page shows type and stage in its header already, so not again here. */
  withTypeAndStage?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {withTypeAndStage ? (
        <span className={cn(pill, "border-line text-ink border bg-white")}>
          {he.items.types[item.type]}
        </span>
      ) : null}
      {!withTypeAndStage ? null : item.is_paused ? (
        <span className={cn(pill, "bg-orange-50 text-orange-800")}>
          {he.items.paused} · {he.items.stagePrefix} {he.items.stages[item.stage]}
        </span>
      ) : (
        <span className={cn(pill, STAGE_COLORS[item.stage])}>
          {he.items.stagePrefix} {he.items.stages[item.stage]}
        </span>
      )}
      {item.parked && !item.archived_at ? (
        <span className={cn(pill, "bg-indigo-50 text-indigo-800")}>{he.parking.badge}</span>
      ) : null}
      {stuckDays ? (
        <span
          className={cn(pill, "bg-red-50 font-medium text-red-800")}
          title={he.items.stuckLabel(stuckDays)}
        >
          {he.items.stuck}
        </span>
      ) : null}
      {item.archived_at ? (
        <span className={cn(pill, "bg-slate-200 text-slate-700")}>{he.items.archived}</span>
      ) : null}
      {isShared ? (
        <span className={cn(pill, "bg-violet-50 text-violet-800")} title={he.items.sharedLabel}>
          <UsersIcon width={16} height={16} />
          {he.items.shared}
        </span>
      ) : null}
    </div>
  );
}
