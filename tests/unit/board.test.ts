import { describe, expect, it } from "vitest";
import { boardColumns, canMoveStage, neighborStages } from "@/features/items/board";
import type { ItemListEntry } from "@/features/items/types";
import type { ItemRow } from "@/types/database";

const entry = (id: string, patch: Partial<ItemRow>, role: ItemListEntry["role"] = "owner") =>
  ({
    item: { id, stage: "idea", parked: false, archived_at: null, ...patch } as ItemRow,
    role,
  }) as ItemListEntry;

describe("stage board", () => {
  it("groups items by stage, in stage order, without archived items", () => {
    const cols = boardColumns([
      entry("a", { stage: "building" }),
      entry("b", { stage: "idea" }),
      entry("c", { stage: "idea", parked: true }),
      entry("d", { stage: "active", archived_at: "2026-01-01" }),
      entry("e", { stage: "building" }),
    ]);
    expect(cols.map((c) => c.stage)).toEqual(["idea", "validating", "building", "active"]);
    expect(cols.map((c) => c.entries.map((e) => e.item.id))).toEqual([
      ["b", "c"],
      [],
      ["a", "e"],
      [],
    ]);
  });

  it("knows the stage before and after", () => {
    expect(neighborStages("idea")).toEqual({ prev: null, next: "validating" });
    expect(neighborStages("building")).toEqual({ prev: "validating", next: "active" });
    expect(neighborStages("active")).toEqual({ prev: "building", next: null });
  });

  it("only owners and editors move items", () => {
    expect(canMoveStage(entry("a", {}, "owner"))).toBe(true);
    expect(canMoveStage(entry("a", {}, "editor"))).toBe(true);
    expect(canMoveStage(entry("a", {}, "viewer"))).toBe(false);
  });
});
