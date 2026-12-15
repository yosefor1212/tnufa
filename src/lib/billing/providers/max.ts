import {
  ProviderNotConfiguredError,
  type BillingEvent,
  type CheckoutInput,
  type PaymentProvider,
} from "../provider";
import { verifyHmac } from "../signature";

/**
 * Max (formerly Leumi Card) adapter: empty for now (10e). To finish when payments open:
 * - env: MAX_API_KEY, MAX_WEBHOOK_SECRET (names to confirm with Max's merchant documentation)
 * - the webhook signature: assumed "x-signature", hex HMAC-SHA256 of the body; confirm before going live
 * - createCheckout / cancelSubscription / parseWebhook: map to their API
 */
export const max: PaymentProvider = {
  id: "max",
  isConfigured: () => Boolean(process.env.MAX_WEBHOOK_SECRET && process.env.MAX_API_KEY),
  async createCheckout(input: CheckoutInput) {
    void input;
    throw new ProviderNotConfiguredError("max");
  },
  async cancelSubscription(ref: string) {
    void ref;
    throw new ProviderNotConfiguredError("max");
  },
  verifyWebhook: (rawBody, headers) =>
    verifyHmac(rawBody, headers.get("x-signature"), process.env.MAX_WEBHOOK_SECRET, "hex"),
  parseWebhook(rawBody: string): BillingEvent {
    void rawBody;
    return { kind: "ignored", eventId: "unknown" };
  },
};
