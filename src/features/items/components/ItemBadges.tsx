import { he } from "@/lib/i18n/he";
import { cn } from "@/components/ui";
import { UsersIcon } from "@/components/ui/icons";
import type { ItemRow } from "@/types/database";

const pill = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-sm";

const STAGE_COLORS: Record<ItemRow["stage"], string> = {
  idea: "bg-wash text-muted",
  validating: "bg-wash text-ink",
  building: "bg-wash text-ink",
  active: "bg-wash text-ink",
};

export function ItemBadges({
  item,
  isShared,
  stuckDays,
  withTypeAndStage = true,
  inFocus = false,
}: {
  item: ItemRow;
  isShared: boolean;
  /** Set when the item is stuck: the user's threshold, for the tooltip. */
  stuckDays?: number | null;
  /** 17ז: the item page shows type and stage in its header already, so not again here. */
  withTypeAndStage?: boolean;
  /** 18: "בפוקוס עכשיו". */
  inFocus?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {inFocus ? (
        <span className={cn(pill, "text-ink ring-brand-700 font-semibold ring-2 ring-inset")}>
          <span aria-hidden="true">◎</span> {he.stage1.focus.badge}
        </span>
      ) : null}
      {withTypeAndStage ? (
        <span className={cn(pill, "border-line text-ink border bg-white")}>
          {he.items.types[item.type]}
        </span>
      ) : null}
      {!withTypeAndStage ? null : item.is_paused ? (
        <span className={cn(pill, "bg-wash text-ink")}>
          {he.items.paused} · {he.items.stagePrefix} {he.items.stages[item.stage]}
        </span>
      ) : (
        <span className={cn(pill, STAGE_COLORS[item.stage])}>
          {he.items.stagePrefix} {he.items.stages[item.stage]}
        </span>
      )}
      {item.parked && !item.archived_at ? (
        <span className={cn(pill, "bg-wash text-ink")}>{he.parking.badge}</span>
      ) : null}
      {stuckDays ? (
        <span
          className={cn(pill, "bg-wash text-ink font-medium")}
          title={he.items.stuckLabel(stuckDays)}
        >
          {he.items.stuck}
        </span>
      ) : null}
      {item.archived_at ? (
        <span className={cn(pill, "bg-line text-muted")}>
          {item.not_relevant_at ? he.stage1.notRelevant.badge : he.items.archived}
        </span>
      ) : null}
      {isShared ? (
        <span className={cn(pill, "bg-wash text-ink")} title={he.items.sharedLabel}>
          <UsersIcon width={16} height={16} />
          {he.items.shared}
        </span>
      ) : null}
    </div>
  );
}
