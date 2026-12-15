import { describe, expect, it } from "vitest";
import {
  FALLBACK_LIMITS,
  becomesActive,
  canAddMember,
  canAddActiveItem,
  canDo,
  effectivePlan,
  normalizePlan,
  planAllows,
} from "@/lib/permissions";

describe("permissions", () => {
  it("matches the role table", () => {
    expect(canDo("owner", "delete")).toBe(true);
    expect(canDo("editor", "editContent")).toBe(true);
    expect(canDo("editor", "manageMembers")).toBe(false);
    expect(canDo("editor", "archive")).toBe(false);
    expect(canDo("viewer", "view")).toBe(true);
    expect(canDo("viewer", "editContent")).toBe(false);
    expect(canDo(null, "view")).toBe(false);
  });

  it("features stay open on every plan", () => {
    expect(planAllows("free", "createItem")).toBe(true);
  });

  it("plans (10a): unknown = free; a free month is Pro until it ends, then Free", () => {
    const now = new Date("2026-12-16T12:00:00Z");
    expect(normalizePlan("weird")).toBe("free");
    expect(effectivePlan({ plan: "founder" }, now).plan).toBe("founder");
    expect(effectivePlan({ plan: "free", trial_ends_at: "2027-01-15T12:00:00Z" }, now)).toEqual({
      plan: "pro",
      savedPlan: "free",
      trialEndsAt: "2027-01-15T12:00:00Z",
    });
    expect(effectivePlan({ plan: "free", trial_ends_at: "2026-12-01T00:00:00Z" }, now)).toEqual({
      plan: "free",
      savedPlan: "free",
      trialEndsAt: null,
    });
    // a free month never lowers a paid plan
    expect(effectivePlan({ plan: "family", trial_ends_at: "2027-01-15T12:00:00Z" }, now).plan).toBe(
      "family",
    );
  });

  it("active-items limit only while billing is on", () => {
    expect(canAddActiveItem(FALLBACK_LIMITS.free, 2, false)).toBe(true);
    expect(canAddActiveItem(FALLBACK_LIMITS.free, 1, true)).toBe(true);
    expect(canAddActiveItem(FALLBACK_LIMITS.free, 2, true)).toBe(false);
    expect(canAddActiveItem(FALLBACK_LIMITS.pro, 99, true)).toBe(true);
  });
});

describe("plan limits on changes (10c)", () => {
  const parked = { parked: true, is_paused: false, archived_at: null };
  it("knows when an item becomes active", () => {
    expect(becomesActive(parked, { parked: false })).toBe(true);
    expect(becomesActive({ ...parked, is_paused: true }, { parked: false })).toBe(false);
    expect(
      becomesActive({ parked: false, is_paused: true, archived_at: null }, { is_paused: false }),
    ).toBe(true);
    expect(
      becomesActive({ parked: false, is_paused: false, archived_at: "x" }, { archived_at: null }),
    ).toBe(true);
    expect(
      becomesActive({ parked: false, is_paused: false, archived_at: null }, { is_paused: false }),
    ).toBe(false);
    expect(
      becomesActive({ parked: false, is_paused: false, archived_at: null }, { parked: true }),
    ).toBe(false);
  });
  it("counts people against the plan only while billing is on", () => {
    expect(canAddMember({ maxActiveItems: 2, maxMembers: 1 }, 1, false)).toBe(true);
    expect(canAddMember({ maxActiveItems: 2, maxMembers: 1 }, 1, true)).toBe(false);
    expect(canAddMember({ maxActiveItems: null, maxMembers: 5 }, 4, true)).toBe(true);
    expect(canAddMember({ maxActiveItems: null, maxMembers: 5 }, 5, true)).toBe(false);
  });
});
