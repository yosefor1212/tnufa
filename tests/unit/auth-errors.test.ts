import { describe, expect, it } from "vitest";
import { he } from "@/lib/i18n/he";
import {
  authErrorMessage,
  hashErrorMessage,
  isEmailNotConfirmed,
  safeNextPath,
} from "@/features/auth/errors";

describe("auth helpers", () => {
  it("translates common Supabase errors to Hebrew", () => {
    expect(authErrorMessage({ code: "invalid_credentials" })).toContain("לא נכונים");
    expect(authErrorMessage({ code: "user_already_exists" })).toContain("כבר קיים");
    expect(authErrorMessage({ message: "something odd" })).toContain("נסו שוב");
  });

  it("only allows in-app redirect paths", () => {
    expect(safeNextPath("/items")).toBe("/items");
    expect(safeNextPath("//evil.com")).toBe("/today");
    expect(safeNextPath("https://evil.com")).toBe("/today");
    expect(safeNextPath("/\\evil.com")).toBe("/today");
    expect(safeNextPath(null)).toBe("/today");
  });
});

describe("link errors in the URL hash", () => {
  it("explains an expired or used confirmation link", () => {
    expect(
      hashErrorMessage("#error=access_denied&error_code=otp_expired&error_description=x"),
    ).toBe(he.auth.errors.linkExpired);
  });
  it("ignores a hash without an error", () => {
    expect(hashErrorMessage("")).toBeNull();
    expect(hashErrorMessage("#section")).toBeNull();
  });
  it("recognises an unconfirmed-email sign-in error", () => {
    expect(isEmailNotConfirmed({ code: "email_not_confirmed" })).toBe(true);
    expect(isEmailNotConfirmed({ code: "invalid_credentials" })).toBe(false);
  });
});
