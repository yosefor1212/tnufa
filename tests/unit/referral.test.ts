import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { cleanRef, refCodeFor, REF_PATTERN } from "@/lib/referral";

describe("refCodeFor", () => {
  it("is a short code that does not contain the account id", () => {
    const id = "6f1c2a7e-0000-4000-8000-1234567890ab";
    const code = refCodeFor(id);
    expect(code).toMatch(REF_PATTERN);
    expect(id.replace(/-/g, "")).not.toContain(code);
  });

  it("is stable per user and differs between users", () => {
    expect(refCodeFor("a")).toBe(refCodeFor("a"));
    expect(refCodeFor("a")).not.toBe(refCodeFor("b"));
  });
});

describe("cleanRef", () => {
  it("keeps a valid code", () => {
    expect(cleanRef(refCodeFor("x"))).toBe(refCodeFor("x"));
  });

  it("drops anything else", () => {
    expect(cleanRef(undefined)).toBeNull();
    expect(cleanRef("")).toBeNull();
    expect(cleanRef("ABCDEFGH")).toBeNull();
    expect(cleanRef("abc")).toBeNull();
    expect(cleanRef("abcdefgh1")).toBeNull();
    expect(cleanRef("<script>")).toBeNull();
    expect(cleanRef(["abcdefgh"])).toBeNull();
  });
});
