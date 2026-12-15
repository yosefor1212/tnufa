import { describe, expect, it } from "vitest";
import {
  CONSENT_VERSION,
  isMarketingChannel,
  needsTrialReminder,
  normalizePhone,
  trialDaysLeft,
} from "@/lib/billing/consent";
import { unsubscribeFooter, unsubscribeUrl } from "@/lib/email/footer";
import { he } from "@/lib/i18n/he";

const now = new Date("2026-12-15T10:00:00Z");
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();

describe("marketing consent (10b)", () => {
  it("keeps the exact signup wording, with a version", () => {
    expect(he.billing.consent.wording).toBe(
      "אני מסכים/ה לקבל מתנופה עדכונים ופרסומות במייל, בוואטסאפ וב-SMS, ומקבל/ת חודש מלא חינם. אפשר להסיר בכל רגע.",
    );
    expect(CONSENT_VERSION).toMatch(/^signup-v\d+$/);
  });

  it("normalizes phone numbers like the database constraint", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("  ")).toBeNull();
    expect(normalizePhone("050-123 4567")).toBe("0501234567");
    expect(normalizePhone("+972 (50) 1234567")).toBe("+972501234567");
    expect(normalizePhone("12ab")).toBe("invalid");
    expect(normalizePhone("12345")).toBe("invalid");
  });

  it("knows the channels", () => {
    expect(isMarketingChannel("sms")).toBe(true);
    expect(isMarketingChannel("fax")).toBe(false);
    expect(isMarketingChannel(null)).toBe(false);
  });

  it("counts the free month's days and reminds once, 3 days before", () => {
    expect(trialDaysLeft(null, now)).toBeNull();
    expect(trialDaysLeft(inDays(-1), now)).toBeNull();
    expect(trialDaysLeft(inDays(30), now)).toBe(30);
    expect(trialDaysLeft(inDays(2.5), now)).toBe(3);
    expect(needsTrialReminder(inDays(4), null, now)).toBe(false);
    expect(needsTrialReminder(inDays(3), null, now)).toBe(true);
    expect(needsTrialReminder(inDays(3), now.toISOString(), now)).toBe(false);
    expect(needsTrialReminder(inDays(-1), null, now)).toBe(false);
  });

  it("builds the unsubscribe link and footer", () => {
    const url = unsubscribeUrl("https://x.test", "abc-123", "sms");
    expect(url).toBe("https://x.test/unsubscribe?t=abc-123&c=sms");
    const foot = unsubscribeFooter(url, (s) => s.replace(/&/g, "&amp;"));
    expect(foot.text).toContain(url);
    expect(foot.html).toContain("t=abc-123&amp;c=sms");
    expect(unsubscribeFooter(null, (s) => s)).toEqual({ text: "", html: "" });
  });
});
