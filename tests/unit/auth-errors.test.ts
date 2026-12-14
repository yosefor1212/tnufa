import { describe, expect, it } from "vitest";
import { authErrorMessage, safeNextPath } from "@/features/auth/errors";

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
