import { afterEach, describe, expect, it, vi } from "vitest";
import { isProviderId } from "@/lib/billing/provider";
import { getProvider } from "@/lib/billing/providers";
import { signHmac, verifyHmac } from "@/lib/billing/signature";
import { getInvoiceIssuer } from "@/lib/billing/invoices";

afterEach(() => vi.unstubAllEnvs());

describe("payment providers (10e)", () => {
  const body = JSON.stringify({ transaction: { uid: "t-1" } });

  it("checks HMAC signatures in both encodings", () => {
    expect(verifyHmac(body, signHmac(body, "s3cret", "hex"), "s3cret", "hex")).toBe(true);
    expect(verifyHmac(body, signHmac(body, "s3cret", "base64"), "s3cret", "base64")).toBe(true);
    expect(verifyHmac(body, signHmac(body, "other", "hex"), "s3cret", "hex")).toBe(false);
    expect(verifyHmac(body + " ", signHmac(body, "s3cret", "hex"), "s3cret", "hex")).toBe(false);
    expect(verifyHmac(body, null, "s3cret", "hex")).toBe(false);
    expect(verifyHmac(body, "x", undefined, "hex")).toBe(false);
  });

  it("knows only its providers", () => {
    expect(isProviderId("payplus")).toBe(true);
    expect(isProviderId("max")).toBe(true);
    expect(isProviderId("paypal")).toBe(false);
  });

  it("adapters are off without their secrets, and verify with them", async () => {
    const payplus = getProvider("payplus");
    expect(payplus.isConfigured()).toBe(false);
    const headers = new Headers({ hash: signHmac(body, "pp", "base64") });
    expect(payplus.verifyWebhook(body, headers)).toBe(false);
    vi.stubEnv("PAYPLUS_WEBHOOK_SECRET", "pp");
    expect(payplus.verifyWebhook(body, headers)).toBe(true);
    expect(payplus.parseWebhook(body)).toEqual({ kind: "ignored", eventId: "t-1" });
    await expect(
      payplus.createCheckout({
        userId: "u",
        email: "a@b.c",
        planId: "pro",
        period: "monthly",
        amountAgorot: 1490,
        successUrl: "",
        cancelUrl: "",
      }),
    ).rejects.toThrow(/not configured/);

    const max = getProvider("max");
    vi.stubEnv("MAX_WEBHOOK_SECRET", "mx");
    expect(
      max.verifyWebhook(body, new Headers({ "x-signature": signHmac(body, "mx", "hex") })),
    ).toBe(true);
  });

  it("issues no invoices until an issuer is chosen", async () => {
    expect(
      await getInvoiceIssuer().issue({
        paymentId: "p",
        userEmail: "a@b.c",
        userName: "א",
        amountAgorot: 1490,
        description: "x",
        paidAt: "2026-12-15T00:00:00Z",
      }),
    ).toBeNull();
  });
});
