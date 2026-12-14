import { describe, expect, it } from "vitest";
import { isActiveItem, parkingStatus } from "@/features/items/parking";

const item = {
  created_at: "2026-12-01T10:00:00Z",
  score_need: null,
  score_payer: null,
  score_cost: null,
  score_profit: null,
  score_edge: null,
  score_scale: null,
  score_independence: null,
};
const full = {
  ...item,
  score_need: 3,
  score_payer: 3,
  score_cost: 3,
  score_profit: 3,
  score_edge: 3,
  score_scale: 3,
  score_independence: 3,
};
const rules = { parking_days: 7, parking_score_unlock: true };

describe("parking (stage 8c)", () => {
  it("waits the configured number of days", () => {
    const s = parkingStatus(item, rules, new Date("2026-12-08T09:59:00Z"));
    expect(s.canActivate).toBe(false);
    expect(s.unlockAt).toBe("2026-12-08T10:00:00.000Z");
    expect(parkingStatus(item, rules, new Date("2026-12-08T10:00:00Z")).canActivate).toBe(true);
  });

  it("a complete scorecard unlocks early, only when that rule is on", () => {
    const now = new Date("2026-12-02T10:00:00Z");
    expect(parkingStatus(full, rules, now).canActivate).toBe(true);
    expect(parkingStatus(full, { ...rules, parking_score_unlock: false }, now).canActivate).toBe(
      false,
    );
    // a partial scorecard does not count
    expect(parkingStatus({ ...full, score_edge: null }, rules, now).canActivate).toBe(false);
  });

  it("0 days = can be activated right away", () => {
    const now = new Date(item.created_at);
    expect(parkingStatus(item, { ...rules, parking_days: 0 }, now).canActivate).toBe(true);
  });

  it("active = not parked, not paused, not archived", () => {
    const base = { parked: false, is_paused: false, archived_at: null };
    expect(isActiveItem(base)).toBe(true);
    expect(isActiveItem({ ...base, parked: true })).toBe(false);
    expect(isActiveItem({ ...base, is_paused: true })).toBe(false);
    expect(isActiveItem({ ...base, archived_at: "2026-12-01T00:00:00Z" })).toBe(false);
  });
});
