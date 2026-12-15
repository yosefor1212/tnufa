import { describe, expect, it } from "vitest";
import { defaultItemFor, modeForPath } from "@/features/quick-add/defaults";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const G = "00000000-0000-4000-8000-00000000000c";
const items = [{ id: A }, { id: B }, { id: G }];

describe("quick add defaults (17ב)", () => {
  it("opens the task tab on task screens and item pages, the idea tab elsewhere", () => {
    expect(modeForPath("/today")).toBe("task");
    expect(modeForPath("/today/plan")).toBe("task");
    expect(modeForPath("/calendar")).toBe("task");
    expect(modeForPath("/focus")).toBe("task");
    expect(modeForPath(`/items/${A}`)).toBe("task");
    expect(modeForPath("/items")).toBe("idea");
    expect(modeForPath("/items/board")).toBe("idea");
    expect(modeForPath("/reports")).toBe("idea");
    expect(modeForPath("/todays")).toBe("idea");
  });

  it("picks the open item, then the last one used, then the general item", () => {
    expect(defaultItemFor(`/items/${B}`, items, G, A)).toBe(B);
    expect(defaultItemFor("/today", items, G, A)).toBe(A);
    expect(defaultItemFor("/today", items, G, null)).toBe(G);
    // a remembered item that is gone (archived, no longer editable) is skipped
    expect(defaultItemFor("/today", items, G, "gone")).toBe(G);
    expect(defaultItemFor("/today", items, null, null)).toBe("");
  });
});
