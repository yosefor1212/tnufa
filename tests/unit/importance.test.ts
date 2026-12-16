import { describe, expect, it } from "vitest";
import {
  compareByImportance,
  isInFocus,
  moveId,
  sortByImportance,
} from "@/features/items/importance";

const base = { importance_rank: null, focus_now: false, focus_until: null };

describe("importance order and focus", () => {
  it("is in focus until its end date, inclusive", () => {
    expect(isInFocus({ focus_now: true, focus_until: null }, "2027-01-01")).toBe(true);
    expect(isInFocus({ focus_now: true, focus_until: "2027-01-01" }, "2027-01-01")).toBe(true);
    expect(isInFocus({ focus_now: true, focus_until: "2026-12-31" }, "2027-01-01")).toBe(false);
    expect(isInFocus({ focus_now: false, focus_until: null }, "2027-01-01")).toBe(false);
  });

  it("puts focus first, then manual rank, then unranked in the incoming order", () => {
    const a = { item: { ...base }, id: "a" };
    const b = { item: { ...base, importance_rank: 2 }, id: "b" };
    const c = { item: { ...base, importance_rank: 1 }, id: "c" };
    const d = { item: { ...base, focus_now: true }, id: "d" };
    const e = { item: { ...base, focus_now: true, focus_until: "2020-01-01" }, id: "e" };
    const sorted = sortByImportance([a, b, c, d, e], "2027-01-01").map((x) => x.id);
    expect(sorted).toEqual(["d", "c", "b", "a", "e"]);
    expect(compareByImportance(a.item, a.item, "2027-01-01")).toBe(0);
  });

  it("moves an id and clamps the index", () => {
    expect(moveId(["a", "b", "c"], "c", 0)).toEqual(["c", "a", "b"]);
    expect(moveId(["a", "b", "c"], "a", 99)).toEqual(["b", "c", "a"]);
    expect(moveId(["a", "b", "c"], "x", 1)).toEqual(["a", "b", "c"]);
  });
});
