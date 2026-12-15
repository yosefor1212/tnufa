import { RECURRENCE_FREQS, TASK_KINDS, URGENCIES, parseRecurrence } from "@/lib/planning";
import type { TaskKind, TaskRow, TaskUrgency } from "@/types/database";

/**
 * Calendar feed filters (11c), carried in the link's query string, so one secret link can be
 * added several times with different filters. Empty lists mean "everything".
 */
export type FeedScope = "all" | "personal" | "shared";
export type FeedFilters = {
  kinds: TaskKind[];
  urgency: TaskUrgency[];
  timedOnly: boolean;
  items: string[];
  scope: FeedScope;
};

export const NO_FILTERS: FeedFilters = {
  kinds: [],
  urgency: [],
  timedOnly: false,
  items: [],
  scope: "all",
};

const UUID = /^[0-9a-f-]{36}$/i;
const list = (raw: string | null) => (raw ? raw.split(",").filter(Boolean) : []);

export function parseFeedFilters(params: URLSearchParams): FeedFilters {
  const scope = params.get("scope");
  return {
    kinds: list(params.get("kind")).filter((k): k is TaskKind =>
      (TASK_KINDS as readonly string[]).includes(k),
    ),
    urgency: list(params.get("urgency")).filter((u): u is TaskUrgency =>
      (URGENCIES as readonly string[]).includes(u),
    ),
    timedOnly: params.get("timed") === "1",
    items: list(params.get("items"))
      .filter((id) => UUID.test(id))
      .slice(0, 50),
    scope: scope === "personal" || scope === "shared" ? scope : "all",
  };
}

/** The query string for a set of filters ("" when there are none). */
export function feedQuery(f: FeedFilters): string {
  const p = new URLSearchParams();
  if (f.kinds.length) p.set("kind", f.kinds.join(","));
  if (f.urgency.length) p.set("urgency", f.urgency.join(","));
  if (f.timedOnly) p.set("timed", "1");
  if (f.items.length) p.set("items", f.items.join(","));
  if (f.scope !== "all") p.set("scope", f.scope);
  const q = p.toString().replace(/%2C/g, ",");
  return q ? `?${q}` : "";
}

export type FeedTask = Pick<
  TaskRow,
  "item_id" | "urgency" | "scheduled_on" | "scheduled_at" | "due_on" | "status"
> &
  Partial<Pick<TaskRow, "kind">>;

/** Which tasks go in the feed: open, with a day, and passing the filters. */
export function inFeed(task: FeedTask, f: FeedFilters, sharedItems: ReadonlySet<string>): boolean {
  if (task.status !== "open") return false;
  if (!task.scheduled_on && !task.due_on) return false;
  if (f.timedOnly && !(task.scheduled_on && task.scheduled_at)) return false;
  if (f.kinds.length && !f.kinds.includes(task.kind ?? "task")) return false;
  if (f.urgency.length && (!task.urgency || !f.urgency.includes(task.urgency))) return false;
  if (f.items.length && !f.items.includes(task.item_id)) return false;
  if (f.scope === "shared" && !sharedItems.has(task.item_id)) return false;
  if (f.scope === "personal" && sharedItems.has(task.item_id)) return false;
  return true;
}

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/**
 * The calendar's own repeat rule for a recurring task, so the calendar shows the coming
 * occurrences too. None for several times a day or a month day after the 28th (calendars
 * would skip short months, where Tnufa uses their last day).
 */
export function rruleOf(recurrence: unknown): string | null {
  const rule = parseRecurrence(recurrence);
  if (!rule || rule.times.length > 1 || !RECURRENCE_FREQS.includes(rule.freq)) return null;
  const parts = [`FREQ=${rule.freq.toUpperCase()}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`);
  if (rule.freq === "weekly" && rule.weekdays.length) {
    parts.push(`BYDAY=${rule.weekdays.map((d) => BYDAY[d]).join(",")}`);
  }
  if (rule.freq === "monthly" && rule.monthDay) {
    if (rule.monthDay > 28) return null;
    parts.push(`BYMONTHDAY=${rule.monthDay}`);
  }
  return parts.join(";");
}
