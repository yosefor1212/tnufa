/**
 * Payments are infrastructure only until this is turned on (Vercel env BILLING_ENABLED=true).
 * While off: no plan limits are enforced, the pay button says "בקרוב", the webhook answers 503.
 */
export function billingEnabled(): boolean {
  return process.env.BILLING_ENABLED === "true";
}
