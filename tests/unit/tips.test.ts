import { describe, expect, it } from "vitest";
import { pickTip } from "@/features/today/logic";

const calm = {
  overdueCount: 0,
  activeCount: 2,
  activeLimit: 3,
  hasItems: true,
  hasFocus: true,
  goalNoTask: null,
  stuck: null,
  hidden: [],
};
const item = { id: "1", name: "חנות" };

describe("tip card (stage 8e)", () => {
  it("no tip when all is well", () => {
    expect(pickTip(calm)).toBeNull();
  });

  it("one tip, by priority", () => {
    const busy = {
      ...calm,
      overdueCount: 2,
      activeCount: 5,
      hasFocus: false,
      goalNoTask: item,
      stuck: item,
    };
    expect(pickTip(busy)).toEqual({ kind: "overdue", count: 2 });
    expect(pickTip({ ...busy, overdueCount: 0 })).toEqual({
      kind: "too-many-active",
      count: 5,
      limit: 3,
    });
    expect(pickTip({ ...busy, overdueCount: 0, activeCount: 3 })).toEqual({ kind: "no-focus" });
    expect(pickTip({ ...calm, goalNoTask: item, stuck: item })?.kind).toBe("goal-no-task");
    expect(pickTip({ ...calm, stuck: item })?.kind).toBe("stuck");
  });

  it("a hidden tip makes room for the next one", () => {
    expect(pickTip({ ...calm, overdueCount: 1, stuck: item, hidden: ["overdue"] })?.kind).toBe(
      "stuck",
    );
  });

  it("no focus tip for someone with no items yet", () => {
    expect(pickTip({ ...calm, hasItems: false, hasFocus: false })).toBeNull();
  });
});
