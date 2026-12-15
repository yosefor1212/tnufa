/**
 * Subscription plans (stage 10). The ONLY place that decides what a plan allows.
 * The plans themselves (prices, limits) live in the `plans` table; this file has the rules.
 * Limits apply only while payments are on (`billingEnabled()`), and never lock existing data:
 * they only stop *adding* another active item.
 */
export const PLAN_IDS = ["free", "pro", "family", "founder"] as const;
export type Plan = (typeof PLAN_IDS)[number];

export type PlanFeature = "createItem" | "shareItem" | "export" | "reports";

/** What the rules need from a plan row. */
export type PlanLimits = { maxActiveItems: number | null; maxMembers: number };

/** Used when the plans table can't be read (e.g. before its migration runs). */
export const FALLBACK_LIMITS: Record<Plan, PlanLimits> = {
  free: { maxActiveItems: 2, maxMembers: 1 },
  pro: { maxActiveItems: null, maxMembers: 1 },
  family: { maxActiveItems: null, maxMembers: 5 },
  founder: { maxActiveItems: null, maxMembers: 5 },
};

export function normalizePlan(value: string | null | undefined): Plan {
  return PLAN_IDS.find((p) => p === value) ?? "free";
}

export type Entitlement = {
  /** The plan that applies now. */
  plan: Plan;
  /** The plan saved on the profile. */
  savedPlan: Plan;
  /** Pro through the free month (10b) until this time. */
  trialEndsAt: string | null;
};

/**
 * The plan that applies now: the saved one, or Pro while a free month is running
 * (a free month never lowers a paid plan). When it ends: back to Free, with no charge.
 */
export function effectivePlan(
  profile: { plan: string | null | undefined; trial_ends_at?: string | null },
  now: Date,
): Entitlement {
  const savedPlan = normalizePlan(profile.plan);
  const trialEndsAt = profile.trial_ends_at ?? null;
  const inTrial = !!trialEndsAt && new Date(trialEndsAt).getTime() > now.getTime();
  return {
    plan: savedPlan === "free" && inTrial ? "pro" : savedPlan,
    savedPlan,
    trialEndsAt: inTrial ? trialEndsAt : null,
  };
}

/** Can one more item become active? Billing off or no limit: always. */
export function canAddActiveItem(
  limits: PlanLimits,
  activeCount: number,
  billingOn: boolean,
): boolean {
  if (!billingOn || limits.maxActiveItems === null) return true;
  return activeCount < limits.maxActiveItems;
}

/** Would this change make an item count as active (it wasn't before, and will be after)? */
export function becomesActive(
  before: { parked: boolean; is_paused: boolean; archived_at: string | null },
  patch: { parked?: boolean; is_paused?: boolean; archived_at?: string | null },
): boolean {
  const after = { ...before, ...patch };
  const active = (x: typeof before) => !x.parked && !x.is_paused && !x.archived_at;
  return !active(before) && active(after);
}

/** Can one more person join an item (members + pending invites, owner included)? */
export function canAddMember(limits: PlanLimits, peopleCount: number, billingOn: boolean): boolean {
  if (!billingOn) return true;
  return peopleCount < limits.maxMembers;
}

/** Features beyond the active-items limit: open on every plan for now. */
export function planAllows(plan: Plan, feature: PlanFeature): boolean {
  void plan;
  void feature;
  return true;
}
