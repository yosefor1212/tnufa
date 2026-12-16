import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { EmptyState, PageHeader } from "@/components/ui";
import { ChevronIcon } from "@/components/ui/icons";
import type { ItemListEntry } from "../types";
import { ItemOrderList } from "./ItemOrderList";

/** 18: "סדר חשיבות": my manual order of the items I own, separate from the feasibility score. */
export function ItemOrderView({ entries }: { entries: ItemListEntry[] }) {
  const t = he.stage1.order;
  const mine = entries.filter((e) => e.role === "owner" && !e.item.is_general);
  return (
    <>
      <Link href="/items" className="text-ink mb-2 inline-flex min-h-11 items-center gap-1">
        <ChevronIcon width={20} height={20} className="rotate-180" />
        {t.back}
      </Link>
      <PageHeader title={t.title} subtitle={t.intro} />
      <div data-tour="order-list">
        {mine.length ? (
          <>
            <ItemOrderList
              rows={mine.map((e) => ({
                id: e.item.id,
                name: e.item.name,
                type: e.item.type,
                inFocus: Boolean(e.inFocus),
              }))}
            />
            <p className="text-muted mt-2 text-sm">{t.onlyMine}</p>
          </>
        ) : (
          <EmptyState title={t.empty} body="" />
        )}
      </div>
    </>
  );
}
