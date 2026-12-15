import "server-only";
import { billingEnabled } from "@/lib/billing/flag";
import {
  FALLBACK_LIMITS,
  effectivePlan,
  type Entitlement,
  type PlanLimits,
} from "@/lib/permissions";
import { isMissingTable } from "@/lib/supabase/missing-column";
import { createClient } from "@/lib/supabase/server";
import { requireProfile } from "@/features/auth";
import type { PaymentRow, PlanRow } from "@/types/database";

/** Prices when the plans table can't be read yet (same as migration 0019). */
const FALLBACK_PLANS: PlanRow[] = [
  {
    id: "free",
    name: "חינם",
    monthly_price_agorot: 0,
    yearly_price_agorot: 0,
    max_active_items: 2,
    max_members: 1,
    sort: 1,
    is_public: true,
    updated_at: "",
  },
  {
    id: "pro",
    name: "פרו",
    monthly_price_agorot: 1490,
    yearly_price_agorot: 11900,
    max_active_items: null,
    max_members: 1,
    sort: 2,
    is_public: true,
    updated_at: "",
  },
  {
    id: "family",
    name: "משפחתי",
    monthly_price_agorot: 2490,
    yearly_price_agorot: 19900,
    max_active_items: null,
    max_members: 5,
    sort: 3,
    is_public: true,
    updated_at: "",
  },
];

/** The plans for the pricing page, cheapest first. */
export async function getPublicPlans(): Promise<PlanRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plans")
    .select("*")
    .eq("is_public", true)
    .order("sort");
  if (isMissingTable(error) || !data?.length) return FALLBACK_PLANS;
  if (error) throw error;
  return data;
}

export type MyBilling = Entitlement & {
  userId: string;
  limits: PlanLimits;
  planName: string;
  activeCount: number;
  billingOn: boolean;
};

/** My plan right now, its limits, and how many active items I own. */
export async function getMyBilling(): Promise<MyBilling> {
  const profile = await requireProfile();
  const supabase = await createClient();
  const ent = effectivePlan(profile, new Date());
  const [{ data: row }, { count }] = await Promise.all([
    supabase.from("plans").select("*").eq("id", ent.plan).maybeSingle(),
    supabase
      .from("items")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", profile.id)
      .eq("parked", false)
      .eq("is_paused", false)
      .is("archived_at", null),
  ]);
  return {
    ...ent,
    userId: profile.id,
    limits: row
      ? { maxActiveItems: row.max_active_items, maxMembers: row.max_members }
      : FALLBACK_LIMITS[ent.plan],
    planName: row?.name ?? FALLBACK_PLANS.find((p) => p.id === ent.plan)?.name ?? "מייסד/ת",
    activeCount: count ?? 0,
    billingOn: billingEnabled(),
  };
}

/** The plan I'm on now, or null when nobody is logged in (the pricing page is public). */
export async function getCurrentPlanId(): Promise<string | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return null;
  const billing = await getMyBilling();
  return billing.plan;
}

/** My payments, newest first (10e). Empty before migration 0021 runs. */
export async function getMyPayments(): Promise<PaymentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(24);
  if (isMissingTable(error)) return [];
  if (error) throw error;
  return data ?? [];
}
