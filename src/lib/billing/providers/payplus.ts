import {
  ProviderNotConfiguredError,
  type BillingEvent,
  type CheckoutInput,
  type PaymentProvider,
} from "../provider";
import { verifyHmac } from "../signature";

/**
 * PayPlus adapter: empty for now (10e). To finish when payments open:
 * - env: PAYPLUS_API_KEY, PAYPLUS_SECRET_KEY, PAYPLUS_TERMINAL_UID, PAYPLUS_WEBHOOK_SECRET
 * - createCheckout: PayPlus "generate payment link" with a recurring-payment setting
 * - the webhook signature: PayPlus sends a "hash" header, base64 HMAC-SHA256 of the body
 *   (check against their current documentation before going live)
 * - parseWebhook: map their transaction / recurring fields to BillingEvent
 */
export const payplus: PaymentProvider = {
  id: "payplus",
  isConfigured: () => Boolean(process.env.PAYPLUS_WEBHOOK_SECRET && process.env.PAYPLUS_API_KEY),
  async createCheckout(input: CheckoutInput) {
    void input;
    throw new ProviderNotConfiguredError("payplus");
  },
  async cancelSubscription(ref: string) {
    void ref;
    throw new ProviderNotConfiguredError("payplus");
  },
  verifyWebhook: (rawBody, headers) =>
    verifyHmac(rawBody, headers.get("hash"), process.env.PAYPLUS_WEBHOOK_SECRET, "base64"),
  parseWebhook(rawBody: string): BillingEvent {
    return { kind: "ignored", eventId: eventIdOf(rawBody) };
  },
};

function eventIdOf(rawBody: string): string {
  try {
    const body = JSON.parse(rawBody) as { transaction?: { uid?: unknown } };
    return typeof body.transaction?.uid === "string" ? body.transaction.uid : "unknown";
  } catch {
    return "unknown";
  }
}
