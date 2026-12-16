import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { ProgressRing, cn } from "@/components/ui";
import type { ItemRow } from "@/types/database";
import { scorecard } from "../scorecard";

/**
 * The item page's header band (9e), in the area's color: ideas purple, businesses dark green.
 * Name, type and stage, and the feasibility score out of 100 (17ז) in a circle.
 */
export function ItemHeader({ item, children }: { item: ItemRow; children?: React.ReactNode }) {
  const total = scorecard(item).score;
  const stage = item.is_paused
    ? he.items.paused
    : `${he.items.stagePrefix} ${he.items.stages[item.stage]}`;
  return (
    <header
      data-tour="item-header"
      className={cn(
        "tnufa-hero rounded-3xl p-5 text-white print:bg-white print:p-0 print:text-black",
        item.type === "idea" ? "bg-idea-600" : "bg-brand-900",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-white/90 print:text-black">
            {he.items.types[item.type]} · {stage}
          </p>
          <h1 className="text-2xl font-bold break-words">{item.name}</h1>
        </div>
        {total !== null ? (
          <ProgressRing
            value={total / 100}
            size={64}
            stroke={6}
            trackClass="stroke-white/25"
            barClass="stroke-lime"
          >
            <span className="text-center text-sm leading-tight font-bold">
              <span className="sr-only">{he.scorecard.section}: </span>
              {total}
              <span className="block text-[0.65rem] font-normal">/100</span>
            </span>
          </ProgressRing>
        ) : null}
      </div>
      {children ? <div className="mt-3 flex flex-wrap gap-2 print:hidden">{children}</div> : null}
    </header>
  );
}

/** "Item report" link, light on the band. */
/** A small outlined button on the colored header (white on the header's color keeps its contrast). */
export const HEADER_LINK =
  "inline-flex min-h-11 items-center rounded-xl border border-white/80 px-3 text-sm font-medium text-white hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-white print:hidden";

export function ItemReportLink({ itemId }: { itemId: string }) {
  return (
    <Link href={`/reports?mode=item&item=${itemId}`} className={HEADER_LINK}>
      {he.reports.itemReportLink}
    </Link>
  );
}
