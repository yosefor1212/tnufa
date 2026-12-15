/**
 * Payment provider interface (10e). Infrastructure only: nothing charges while BILLING_ENABLED is off.
 * Each adapter (PayPlus, Max) turns its own webhook into a BillingEvent, so the rest of the
 * app never sees provider-specific shapes.
 */
export type ProviderId = "payplus" | "max";
export const PROVIDER_IDS: readonly ProviderId[] = ["payplus", "max"];

export function isProviderId(value: string): value is ProviderId {
  return (PROVIDER_IDS as readonly string[]).includes(value);
}

export type BillingPeriod = "monthly" | "yearly";

export type CheckoutInput = {
  userId: string;
  email: string;
  planId: string;
  period: BillingPeriod;
  amountAgorot: number;
  successUrl: string;
  cancelUrl: string;
};

/** What a webhook means, in our words. */
export type BillingEvent =
  | {
      kind: "subscription_active";
      eventId: string;
      subscriptionRef: string;
      userId: string;
      planId: string;
      period: BillingPeriod;
      periodEnd: string;
    }
  | {
      kind: "payment_succeeded" | "payment_failed" | "payment_refunded";
      eventId: string;
      subscriptionRef: string | null;
      paymentRef: string;
      userId: string;
      amountAgorot: number;
      paidAt: string;
    }
  | { kind: "subscription_canceled"; eventId: string; subscriptionRef: string; endsAt: string }
  | { kind: "ignored"; eventId: string };

export class ProviderNotConfiguredError extends Error {
  constructor(provider: ProviderId) {
    super(`payment provider ${provider} is not configured`);
  }
}

export interface PaymentProvider {
  readonly id: ProviderId;
  /** Is its secret set (env)? Without it the webhook refuses everything. */
  isConfigured(): boolean;
  /** A hosted payment page for a new subscription. */
  createCheckout(input: CheckoutInput): Promise<{ url: string }>;
  /** Stops renewing at the provider; the plan stays until the period ends. */
  cancelSubscription(subscriptionRef: string): Promise<void>;
  /** true only if the body was signed with our secret. */
  verifyWebhook(rawBody: string, headers: Headers): boolean;
  /** The verified body as our event (or "ignored"). */
  parseWebhook(rawBody: string): BillingEvent;
}
