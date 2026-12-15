import { connection } from "next/server";
import { billingEnabled } from "@/lib/billing/flag";
import { isProviderId } from "@/lib/billing/provider";
import { getProvider } from "@/lib/billing/providers";
import { createAdminClient } from "@/lib/supabase/admin";
import { applyBillingEvent } from "@/features/billing";
import type { Json } from "@/types/database";

/**
 * Payment provider webhook (10e): /api/billing/webhook/payplus or /max.
 * Off until BILLING_ENABLED=true (503). The body must be signed with the provider's
 * webhook secret (HMAC-SHA256), or nothing happens (401). Each event is handled once.
 */
export async function POST(request: Request, ctx: RouteContext<"/api/billing/webhook/[provider]">) {
  await connection();
  if (!billingEnabled()) return Response.json({ error: "billing disabled" }, { status: 503 });
  const { provider: id } = await ctx.params;
  if (!isProviderId(id)) return Response.json({ error: "unknown provider" }, { status: 404 });
  const provider = getProvider(id);
  if (!provider.isConfigured()) {
    return Response.json({ error: "provider not configured" }, { status: 503 });
  }
  const rawBody = await request.text();
  if (!provider.verifyWebhook(rawBody, request.headers)) {
    return Response.json({ error: "bad signature" }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return Response.json({ error: "SUPABASE_SECRET_KEY is not set" }, { status: 500 });
  let payload: Json;
  try {
    payload = JSON.parse(rawBody) as Json;
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  try {
    const result = await applyBillingEvent(admin, id, provider.parseWebhook(rawBody), payload);
    return Response.json({ ok: true, result });
  } catch (error) {
    console.error("billing webhook failed", error instanceof Error ? error.message : error);
    return Response.json({ ok: false }, { status: 500 });
  }
}
