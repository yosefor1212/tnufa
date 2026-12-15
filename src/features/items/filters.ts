import type { ItemStage, ItemType } from "@/types/database";
import { compareByScore } from "./scorecard";
import { MAX_TAG_LENGTH, normalizeTag } from "./tags";
import type { ItemFilters, ItemListEntry } from "./types";

export const ITEM_TYPES: readonly ItemType[] = ["idea", "business"];
export const ITEM_STAGES: readonly ItemStage[] = ["idea", "validating", "building", "active"];

type Params = Record<string, string | string[] | undefined>;

function one(params: Params, key: string): string {
  const v = params[key];
  return typeof v === "string" ? v : "";
}

function pick<T extends string>(value: string, allowed: readonly T[]): T | null {
  return (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

/** Reads list filters from the URL. Unknown values are ignored. */
export function parseItemFilters(params: Params): ItemFilters {
  return {
    q: one(params, "q").trim().slice(0, 100),
    type: pick(one(params, "type"), ITEM_TYPES),
    stage: pick(one(params, "stage"), ITEM_STAGES),
    status: pick(one(params, "status"), ["paused", "active"] as const),
    ownership: pick(one(params, "own"), ["shared", "personal"] as const),
    archive: one(params, "view") === "archive",
    sort: one(params, "sort") === "score" ? "score" : "recent",
    tag: normalizeTag(one(params, "tag")).slice(0, MAX_TAG_LENGTH) || null,
  };
}

/** The filters as a URL query (the same names parseItemFilters reads), for saved filters. */
export function filtersToQuery(f: ItemFilters): string {
  const q = new URLSearchParams();
  if (f.q) q.set("q", f.q);
  if (f.type) q.set("type", f.type);
  if (f.stage) q.set("stage", f.stage);
  if (f.status) q.set("status", f.status);
  if (f.ownership) q.set("own", f.ownership);
  if (f.tag) q.set("tag", f.tag);
  if (f.sort === "score") q.set("sort", "score");
  if (f.archive) q.set("view", "archive");
  return q.toString();
}

export function hasActiveFilters(f: ItemFilters): boolean {
  return Boolean(f.q || f.type || f.stage || f.status || f.ownership || f.tag);
}

const FINAL_LETTERS: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };

/** Lower-case, and treat Hebrew final letters as regular ones ("מתכון" finds "מתכונים"). */
export function normalizeForSearch(text: string): string {
  return text.toLocaleLowerCase("he").replace(/[ךםןףץ]/g, (c) => FINAL_LETTERS[c]);
}

export function applyItemFilters(entries: ItemListEntry[], f: ItemFilters): ItemListEntry[] {
  const q = normalizeForSearch(f.q);
  const filtered = entries.filter(({ item, isShared }) => {
    if (q && !normalizeForSearch(item.name).includes(q)) return false;
    if (f.type && item.type !== f.type) return false;
    if (f.stage && item.stage !== f.stage) return false;
    if (f.status === "paused" && !item.is_paused) return false;
    if (f.status === "active" && item.is_paused) return false;
    if (f.ownership === "shared" && !isShared) return false;
    if (f.ownership === "personal" && isShared) return false;
    if (f.tag && !(item.tags ?? []).includes(f.tag)) return false;
    return true;
  });
  // Array.prototype.sort is stable: equal scores keep the "recently updated" order.
  return f.sort === "score" ? filtered.sort((a, b) => compareByScore(a.item, b.item)) : filtered;
}
