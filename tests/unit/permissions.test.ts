import { describe, expect, it } from "vitest";
import { canDo, planAllows } from "@/lib/permissions";

describe("permissions", () => {
  it("matches the role table", () => {
    expect(canDo("owner", "delete")).toBe(true);
    expect(canDo("editor", "editContent")).toBe(true);
    expect(canDo("editor", "manageMembers")).toBe(false);
    expect(canDo("editor", "archive")).toBe(false);
    expect(canDo("viewer", "view")).toBe(true);
    expect(canDo("viewer", "editContent")).toBe(false);
    expect(canDo(null, "view")).toBe(false);
  });

  it("free plan has no limits in version 1", () => {
    expect(planAllows("free", "createItem")).toBe(true);
  });
});
