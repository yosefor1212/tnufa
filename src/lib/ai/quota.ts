import { effectivePlan } from "@/lib/permissions";

/**
 * Monthly AI assistant requests (stage 3). The same numbers live in the database function
 * ai_monthly_limit() (migration 0040), which is the one that enforces them; this copy is for display.
 * Free plan: a small trial quota. Any paid plan, or the free month: a larger one.
 */
export const AI_LIMIT_FREE = 5;
export const AI_LIMIT_PAID = 100;

export function aiMonthlyLimit(
  profile: { plan: string | null | undefined; trial_ends_at?: string | null },
  now: Date,
): number {
  return effectivePlan(profile, now).plan === "free" ? AI_LIMIT_FREE : AI_LIMIT_PAID;
}
