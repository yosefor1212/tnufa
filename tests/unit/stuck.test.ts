import { describe, expect, it } from "vitest";
import { isInTheWorks, isStuck, lastCompletionByItem } from "@/features/items/stuck";

const TZ = "Asia/Jerusalem";
const base = {
  stage: "building" as const,
  is_paused: false,
  parked: false,
  archived_at: null,
  created_at: "2026-11-01T10:00:00Z",
  stage_changed_at: "2026-11-01T10:00:00Z",
};

describe("stuck items (spec §7, acceptance 9)", () => {
  it("is stuck after 14 days without a completed task", () => {
    expect(isStuck(base, "2026-11-30T10:00:00Z", 14, "2026-12-14", TZ)).toBe(true);
    expect(isStuck(base, "2026-12-01T10:00:00Z", 14, "2026-12-14", TZ)).toBe(false);
  });

  it("with no completion, counts from creation or the last stage change", () => {
    expect(isStuck(base, null, 14, "2026-12-14", TZ)).toBe(true);
    const moved = { ...base, stage_changed_at: "2026-12-10T10:00:00Z" };
    expect(isStuck(moved, null, 14, "2026-12-14", TZ)).toBe(false);
  });

  it("is never stuck when paused, archived, or still an idea", () => {
    expect(isStuck({ ...base, is_paused: true }, null, 14, "2026-12-14", TZ)).toBe(false);
    expect(
      isStuck({ ...base, archived_at: "2026-12-01T00:00:00Z" }, null, 14, "2026-12-14", TZ),
    ).toBe(false);
    expect(isStuck({ ...base, stage: "idea" }, null, 14, "2026-12-14", TZ)).toBe(false);
    expect(isStuck({ ...base, parked: true }, null, 14, "2026-12-14", TZ)).toBe(false);
    expect(isStuck({ ...base, stage: "active" }, null, 14, "2026-12-14", TZ)).toBe(true);
  });

  it("uses the user's threshold", () => {
    expect(isStuck(base, "2026-12-07T10:00:00Z", 7, "2026-12-14", TZ)).toBe(true);
    expect(isStuck(base, "2026-12-07T10:00:00Z", 30, "2026-12-14", TZ)).toBe(false);
  });
});

describe("focus", () => {
  it("counts only validating/building, not paused or archived", () => {
    expect(isInTheWorks(base)).toBe(true);
    expect(isInTheWorks({ ...base, stage: "validating" })).toBe(true);
    expect(isInTheWorks({ ...base, stage: "active" })).toBe(false);
    expect(isInTheWorks({ ...base, is_paused: true })).toBe(false);
  });

  it("finds the latest completion per item", () => {
    const last = lastCompletionByItem([
      { item_id: "a", completed_at: "2026-12-01T00:00:00Z" },
      { item_id: "a", completed_at: "2026-12-05T00:00:00Z" },
      { item_id: "b", completed_at: null },
    ]);
    expect(last.get("a")).toBe("2026-12-05T00:00:00Z");
    expect(last.has("b")).toBe(false);
  });
});
