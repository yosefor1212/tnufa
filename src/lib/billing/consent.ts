import type { MarketingChannel } from "@/types/database";

/** Version of the signup consent wording (he.billing.consent.wording). Bump it whenever the wording changes. */
export const CONSENT_VERSION = "signup-v1";

export const MARKETING_CHANNELS: readonly MarketingChannel[] = ["email", "whatsapp", "sms"];

export function isMarketingChannel(value: unknown): value is MarketingChannel {
  return typeof value === "string" && (MARKETING_CHANNELS as readonly string[]).includes(value);
}

/**
 * A phone number as stored: digits with an optional leading "+", 9–15 digits.
 * Spaces, dashes and brackets are dropped. Empty → null; anything else invalid → "invalid".
 * (Same rule as the profiles_phone_valid constraint in migration 0020.)
 */
export function normalizePhone(raw: string): string | null | "invalid" {
  const cleaned = raw.replace(/[\s\-()]/g, "");
  if (!cleaned) return null;
  return /^\+?[0-9]{9,15}$/.test(cleaned) ? cleaned : "invalid";
}

/** Days left of the free month at `now`, or null when there is none (or it ended). */
export function trialDaysLeft(trialEndsAt: string | null | undefined, now: Date): number | null {
  if (!trialEndsAt) return null;
  const ms = new Date(trialEndsAt).getTime() - now.getTime();
  return ms > 0 ? Math.ceil(ms / 86_400_000) : null;
}

/** The reminder goes once, when 3 days (or fewer) are left and it wasn't sent yet. */
export function needsTrialReminder(
  trialEndsAt: string | null | undefined,
  remindedAt: string | null | undefined,
  now: Date,
): boolean {
  const left = trialDaysLeft(trialEndsAt, now);
  return left !== null && left <= 3 && !remindedAt;
}
