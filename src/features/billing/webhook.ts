import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { BillingEvent, ProviderId } from "@/lib/billing/provider";
import { getInvoiceIssuer } from "@/lib/billing/invoices";
import type { Database, Json } from "@/types/database";

type Admin = SupabaseClient<Database>;

/**
 * Applies a verified webhook event (10e). Each provider event is handled once (billing_events).
 * The plan on the profile follows the subscription; a founder keeps "founder" whatever happens.
 * Returns "duplicate" when the event was already handled.
 */
export async function applyBillingEvent(
  admin: Admin,
  provider: ProviderId,
  event: BillingEvent,
  payload: Json,
): Promise<"applied" | "duplicate" | "ignored"> {
  const { error: seen } = await admin
    .from("billing_events")
    .insert({ provider, event_id: event.eventId, kind: event.kind, payload });
  if (seen?.code === "23505") return "duplicate";
  if (seen) throw seen;
  if (event.kind === "ignored") return "ignored";

  const now = new Date().toISOString();
  switch (event.kind) {
    case "subscription_active": {
      const { error } = await admin.from("subscriptions").upsert(
        {
          user_id: event.userId,
          plan_id: event.planId,
          period: event.period,
          status: "active",
          provider,
          provider_ref: event.subscriptionRef,
          current_period_end: event.periodEnd,
          updated_at: now,
        },
        { onConflict: "provider,provider_ref" },
      );
      if (error) throw error;
      await setPlan(admin, event.userId, event.planId);
      return "applied";
    }
    case "subscription_canceled": {
      // Stops renewing; the plan stays until the period ends (expireSubscriptions in the daily job).
      const { error } = await admin
        .from("subscriptions")
        .update({
          cancel_at_period_end: true,
          canceled_at: now,
          current_period_end: event.endsAt,
          updated_at: now,
        })
        .eq("provider", provider)
        .eq("provider_ref", event.subscriptionRef);
      if (error) throw error;
      return "applied";
    }
    default: {
      const status =
        event.kind === "payment_succeeded"
          ? "succeeded"
          : event.kind === "payment_failed"
            ? "failed"
            : "refunded";
      const { data: sub } = event.subscriptionRef
        ? await admin
            .from("subscriptions")
            .select("id, plan_id, period, cancel_at_period_end")
            .eq("provider", provider)
            .eq("provider_ref", event.subscriptionRef)
            .maybeSingle()
        : { data: null };
      const { data: payment, error } = await admin
        .from("payments")
        .upsert(
          {
            user_id: event.userId,
            subscription_id: sub?.id ?? null,
            amount_agorot: event.amountAgorot,
            status,
            provider,
            provider_ref: event.paymentRef,
            paid_at: event.paidAt,
          },
          { onConflict: "provider,provider_ref" },
        )
        .select("id")
        .single();
      if (error) throw error;
      if (status === "succeeded") {
        await issueInvoice(admin, payment.id, event, sub?.plan_id);
        // a renewal: the paid period starts now
        if (sub && !sub.cancel_at_period_end) {
          const end = new Date(event.paidAt);
          if (sub.period === "yearly") end.setUTCFullYear(end.getUTCFullYear() + 1);
          else end.setUTCMonth(end.getUTCMonth() + 1);
          await admin
            .from("subscriptions")
            .update({ status: "active", current_period_end: end.toISOString(), updated_at: now })
            .eq("id", sub.id);
        }
      }
      if (status === "failed" && sub) {
        await admin
          .from("subscriptions")
          .update({ status: "past_due", updated_at: now })
          .eq("id", sub.id);
      }
      return "applied";
    }
  }
}

async function setPlan(admin: Admin, userId: string, planId: string) {
  const { error } = await admin
    .from("profiles")
    .update({ plan: planId })
    .eq("id", userId)
    .neq("plan", "founder");
  if (error) throw error;
}

async function issueInvoice(
  admin: Admin,
  paymentId: string,
  event: Extract<BillingEvent, { paymentRef: string }>,
  planId: string | undefined,
) {
  const { data: profile } = await admin
    .from("profiles")
    .select("email, display_name")
    .eq("id", event.userId)
    .maybeSingle();
  if (!profile) return;
  const invoice = await getInvoiceIssuer().issue({
    paymentId,
    userEmail: profile.email,
    userName: profile.display_name,
    amountAgorot: event.amountAgorot,
    description: `תנופה: ${planId ?? "מנוי"}`,
    paidAt: event.paidAt,
  });
  if (invoice) {
    await admin
      .from("payments")
      .update({ invoice_number: invoice.number, invoice_url: invoice.url })
      .eq("id", paymentId);
  }
}

/** Daily job: subscriptions past their end go back to Free (founders stay founders). */
export async function expireSubscriptions(admin: Admin, now: Date): Promise<number> {
  const { data, error } = await admin
    .from("subscriptions")
    .update({ status: "expired", updated_at: now.toISOString() })
    .in("status", ["active", "past_due"])
    .lt("current_period_end", now.toISOString())
    .select("user_id");
  if (error) throw error;
  for (const row of data ?? []) {
    const { count } = await admin
      .from("subscriptions")
      .select("id", { count: "exact", head: true })
      .eq("user_id", row.user_id)
      .eq("status", "active");
    if (!count) await setPlan(admin, row.user_id, "free");
  }
  return data?.length ?? 0;
}
