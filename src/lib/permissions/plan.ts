/**
 * Subscription plans. The ONLY place that decides what a plan allows.
 * Version 1 has no payments and no limits: every check returns true.
 */
export type Plan = "free";

export type PlanFeature = "createItem" | "shareItem" | "export" | "reports";

export function normalizePlan(value: string | null | undefined): Plan {
  return value === "free" ? "free" : "free";
}

export function planAllows(plan: Plan, feature: PlanFeature): boolean {
  void plan;
  void feature;
  return true;
}
