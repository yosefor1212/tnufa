import Link from "next/link";
import { he } from "@/lib/i18n/he";
import type { ItemListEntry } from "../types";
import { ItemBadges } from "./ItemBadges";

export function ItemCard({ entry }: { entry: ItemListEntry }) {
  const { item, isShared, doneCount, totalCount, nextTaskTitle } = entry;
  return (
    <li>
      <Link
        href={`/items/${item.id}`}
        className="border-line hover:border-brand-600/40 focus-visible:outline-brand-600 block rounded-2xl border bg-white p-4 transition-colors focus-visible:outline-2"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-lg font-semibold break-words">{item.name}</h2>
          <span className="text-muted shrink-0 text-sm tabular-nums">
            {he.items.tasksProgress(doneCount, totalCount)}
          </span>
        </div>
        <div className="mt-2">
          <ItemBadges
            item={item}
            isShared={isShared}
            stuckDays={entry.isStuck ? entry.stuckDays : null}
          />
        </div>
        <p className="mt-3 text-sm">
          <span className="text-muted">{he.items.nextStep}: </span>
          {nextTaskTitle ?? <span className="text-muted">{he.items.noNextStep}</span>}
        </p>
      </Link>
    </li>
  );
}
