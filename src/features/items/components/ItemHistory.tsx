import { formatDateTime } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import type { ItemEventRow } from "@/types/database";
import { actorName, describeEvent, type HistoryContext } from "../history";

/** Who did what, newest first. */
export function ItemHistory({
  events,
  ctx,
  timeZone,
}: {
  events: ItemEventRow[];
  ctx: HistoryContext;
  timeZone: string;
}) {
  if (!events.length) return <p className="text-muted">{he.items.historyEmpty}</p>;
  return (
    <ol className="space-y-3">
      {events.map((e) => (
        <li key={e.id} className="border-line border-r-2 pr-3">
          <p className="break-words">{describeEvent(e, ctx)}</p>
          <p className="text-muted text-sm">
            <span className="text-ink font-medium">{actorName(e.user_id, ctx)}</span>
            {" · "}
            <time dateTime={e.created_at}>{formatDateTime(e.created_at, timeZone)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}
