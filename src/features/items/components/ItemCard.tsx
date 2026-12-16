import Link from "next/link";
import { he } from "@/lib/i18n/he";
import { ProgressBar } from "@/components/ui";
import type { ItemListEntry } from "../types";
import { scorecard } from "../scorecard";
import { ItemBadges } from "./ItemBadges";
import { TagList } from "./TagList";

export function ItemCard({ entry }: { entry: ItemListEntry }) {
  const { item, isShared, doneCount, totalCount, nextTaskTitle, goal } = entry;
  const total = scorecard(item).score;
  return (
    <li>
      <Link
        href={`/items/${item.id}`}
        className={`border-line hover:border-brand-600/40 focus-visible:outline-brand-600 block rounded-3xl border border-s-4 bg-white p-4 shadow-sm transition-colors focus-visible:outline-2 ${item.type === "idea" ? "border-s-ink" : "border-s-brand-900"}`}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-lg font-semibold break-words">{item.name}</h2>
          <span className="text-muted flex shrink-0 flex-col items-end text-sm tabular-nums">
            <span>{he.items.tasksProgress(doneCount, totalCount)}</span>
            {total !== null ? (
              <span className="text-ink font-medium">{he.scorecard.chip(total)}</span>
            ) : null}
          </span>
        </div>
        <div className="mt-2">
          <ItemBadges
            item={item}
            isShared={isShared}
            stuckDays={entry.isStuck ? entry.stuckDays : null}
            inFocus={entry.inFocus}
          />
        </div>
        {item.tags?.length ? <TagList tags={item.tags} className="mt-2" /> : null}
        {goal ? (
          <div className="mt-3 space-y-1 text-sm">
            <p className="break-words">
              <span className="text-muted">{he.goals.section}: </span>
              {goal.text}
              {goal.overdue ? (
                <span className="text-late ms-2 font-medium">{he.items.goalOverdue}</span>
              ) : null}
            </p>
            {goal.percent !== null ? (
              <ProgressBar
                value={goal.percent}
                label={he.goals.progressLabel}
                tone={goal.overdue ? "danger" : "brand"}
              />
            ) : null}
          </div>
        ) : null}
        <p className="mt-3 text-sm">
          <span className="text-muted">{he.items.nextStep}: </span>
          {nextTaskTitle ?? <span className="text-muted">{he.items.noNextStep}</span>}
        </p>
      </Link>
    </li>
  );
}
