import { describe, expect, it } from "vitest";
import { countByItem } from "@/features/reports/logic";
import type { CompletedTask } from "@/features/reports/types";

const task = (id: string, itemId: string, plannedMin?: number): CompletedTask => ({
  id,
  title: id,
  itemId,
  completedAt: "2026-12-14T10:00:00Z",
  completedBy: "u1",
  late: false,
  plannedMin,
});
const items = [
  { id: "a", name: "אלף", archived: false },
  { id: "b", name: "בית", archived: false },
];

describe("planned time per item in reports", () => {
  it("adds up the estimates of completed tasks, only for items that have any", () => {
    const lines = countByItem([task("1", "a", 30), task("2", "a", 45), task("3", "b")], items);
    expect(lines.find((l) => l.id === "a")?.plannedMin).toBe(75);
    expect(lines.find((l) => l.id === "b")).not.toHaveProperty("plannedMin");
  });
});
