import type { ItemRow, ProfileRow } from "@/types/database";
import { scorecard, type ScoreFields } from "./scorecard";

/*
 * Stage 8c "parking": a new item starts parked and can be activated after
 * `parking_days` days, or earlier once its scorecard is complete (if that rule is on).
 * The same rule is enforced in the database (item_can_unpark).
 */
export type ParkingRules = Pick<ProfileRow, "parking_days" | "parking_score_unlock">;

export type ParkingStatus = {
  canActivate: boolean;
  /** When the waiting period ends (ISO instant). */
  unlockAt: string;
  /** Activation is allowed early once the scorecard is complete. */
  scoreUnlocks: boolean;
  scoreComplete: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function parkingStatus(
  item: Pick<ItemRow, "created_at"> & ScoreFields,
  rules: ParkingRules,
  now: Date = new Date(),
): ParkingStatus {
  const unlock = new Date(new Date(item.created_at).getTime() + rules.parking_days * DAY_MS);
  const scoreComplete = scorecard(item).total !== null;
  return {
    canActivate: now >= unlock || (rules.parking_score_unlock && scoreComplete),
    unlockAt: unlock.toISOString(),
    scoreUnlocks: rules.parking_score_unlock,
    scoreComplete,
  };
}

/** Counts toward the active-items limit: not parked, not paused, not archived. */
export function isActiveItem(item: Pick<ItemRow, "parked" | "is_paused" | "archived_at">): boolean {
  return !item.parked && !item.is_paused && !item.archived_at;
}
