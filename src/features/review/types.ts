import type { GoalStatus } from "@/features/items";
import type { LocalDate } from "@/lib/dates";
import type { ItemEventKind, ItemRow, MemberRole } from "@/types/database";

/** An item with the per-item rules already applied (by the loader, with the items feature). */
export type ReviewItem = Pick<ItemRow, "id" | "name" | "is_paused" | "parked" | "archived_at"> & {
  role: MemberRole;
  stuck: boolean;
  /** Not parked, paused or archived. */
  active: boolean;
  goal: GoalStatus | null;
};

export type ReviewEvent = { item_id: string; kind: ItemEventKind; created_at: string };

export type ReviewInput = {
  items: ReviewItem[];
  /** Events of the last 7 days. */
  events: ReviewEvent[];
  today: LocalDate;
  weekStart: number;
  /** Saved focus rows (any week). */
  focus: { week_of: string; item_id: string; position: number }[];
};

export type ItemRef = { id: string; name: string };

export type ReviewData = {
  /** First and last day of the reviewed 7 days. */
  from: LocalDate;
  to: LocalDate;
  progressed: (ItemRef & { completed: number; stageMoves: number; goalUpdates: number })[];
  stuck: ItemRef[];
  neglected: ItemRef[];
  goalsAtRisk: (ItemRef & { goal: GoalStatus })[];
  /** The week the focus is chosen for, and what's already chosen for it. */
  focusWeekOf: LocalDate;
  focusIds: string[];
  /** Items that can be picked as focus (not archived, not paused). */
  candidates: (ItemRef & { parked: boolean })[];
  /** My focus-timer minutes in the reviewed 7 days (14א). Null before migration 0029. */
  focus?: {
    total: number;
    byItem: { id: string | null; name: string | null; minutes: number }[];
  } | null;
};
