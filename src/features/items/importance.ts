import type { ItemRow } from "@/types/database";

/*
 * 18 (stage 1): the owner's manual importance order and "in focus now". Both are separate from the
 * feasibility score (which appears only on the item page and the ranking).
 */
type FocusFields = Pick<ItemRow, "focus_now" | "focus_until">;
type RankFields = FocusFields & Pick<ItemRow, "importance_rank">;

/** In focus now, and the optional end date (YYYY-MM-DD, inclusive) has not passed. */
export function isInFocus(item: FocusFields, today: string): boolean {
  return Boolean(item.focus_now) && (!item.focus_until || item.focus_until >= today);
}

/** In focus first, then my manual order (ranked before unranked), then whatever order they came in. */
export function compareByImportance(a: RankFields, b: RankFields, today: string): number {
  const fa = isInFocus(a, today) ? 0 : 1;
  const fb = isInFocus(b, today) ? 0 : 1;
  if (fa !== fb) return fa - fb;
  const ra = a.importance_rank ?? Number.POSITIVE_INFINITY;
  const rb = b.importance_rank ?? Number.POSITIVE_INFINITY;
  if (ra === rb) return 0;
  return ra < rb ? -1 : 1;
}

/** Sorts a copy by importance. Array sort is stable, so equal items keep their incoming order. */
export function sortByImportance<T extends { item: RankFields }>(entries: T[], today: string): T[] {
  return [...entries].sort((x, y) => compareByImportance(x.item, y.item, today));
}

/** Moves one id to a new index (clamped) and returns the new order. */
export function moveId(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0) return ids;
  const next = ids.filter((x) => x !== id);
  next.splice(Math.max(0, Math.min(next.length, to)), 0, id);
  return next;
}
