import { afterEach, describe, expect, it, vi } from "vitest";
import {
  emailTaskTitle,
  inboundEmailEnabled,
  inboxAddress,
  parseInboundEmail,
  tokenFromAddresses,
} from "@/lib/inbound-email";

const TOKEN = "0123456789abcdef0123";

describe("email to task (15ג)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is off until enabled with a domain and a secret", () => {
    expect(inboundEmailEnabled()).toBe(false);
    vi.stubEnv("INBOUND_EMAIL_ENABLED", "true");
    vi.stubEnv("INBOUND_EMAIL_DOMAIN", "in.example.com");
    expect(inboundEmailEnabled()).toBe(false);
    vi.stubEnv("INBOUND_EMAIL_SECRET", "s");
    expect(inboundEmailEnabled()).toBe(true);
    expect(inboxAddress(TOKEN)).toBe(`tasks+${TOKEN}@in.example.com`);
  });

  it("reads the provider's JSON", () => {
    expect(
      parseInboundEmail({
        messageId: "<abc@mail>",
        to: `יוסף <TASKS+${TOKEN}@In.Example.com>, other@x.com`,
        cc: ["c@d.com"],
        subject: "Fwd: להתקשר",
        text: "גוף",
      }),
    ).toEqual({
      messageId: "<abc@mail>",
      to: [`tasks+${TOKEN}@in.example.com`, "other@x.com", "c@d.com"],
      subject: "Fwd: להתקשר",
      text: "גוף",
    });
    expect(parseInboundEmail({ to: "a@b.c" })).toBeNull();
    expect(parseInboundEmail("x")).toBeNull();
  });

  it("finds the token only at our domain", () => {
    expect(tokenFromAddresses([`tasks+${TOKEN}@in.example.com`], "in.example.com")).toBe(TOKEN);
    expect(tokenFromAddresses([`tasks+${TOKEN}@evil.com`], "in.example.com")).toBeNull();
    expect(tokenFromAddresses(["tasks+short@in.example.com"], "in.example.com")).toBeNull();
    expect(tokenFromAddresses(["x@y.z", `a+${TOKEN}@in.example.com`], "in.example.com")).toBe(
      TOKEN,
    );
  });

  it("the title: the subject without Fwd/Re, else the first line", () => {
    expect(emailTaskTitle({ subject: "Re: Fwd: הועבר: מחר ב-17:00 לשלוח הצעה", text: "" })).toBe(
      "מחר ב-17:00 לשלוח הצעה",
    );
    expect(emailTaskTitle({ subject: "  ", text: "\n> ציטוט\nלקנות חלב\nעוד" })).toBe("לקנות חלב");
    expect(emailTaskTitle({ subject: "א".repeat(300), text: "" })).toHaveLength(200);
  });
});
