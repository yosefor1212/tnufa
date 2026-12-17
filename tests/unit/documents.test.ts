import { describe, expect, it } from "vitest";
import { parseDocumentUrl, parseVisibility } from "@/features/documents/logic";

describe("documents folder logic", () => {
  it("accepts only http(s) links with a host", () => {
    expect(parseDocumentUrl(" https://drive.google.com/file/d/1 ")).toBe(
      "https://drive.google.com/file/d/1",
    );
    for (const bad of [
      "",
      "javascript:alert(1)",
      "data:text/html,hi",
      "ftp://x.com/a",
      "https://localhost",
      "https://a b.com",
      "not a url",
      `https://x.com/${"a".repeat(2000)}`,
    ]) {
      expect(parseDocumentUrl(bad), bad).toBeNull();
    }
  });

  it("defaults the visibility to everyone", () => {
    expect(parseVisibility("editors")).toBe("editors");
    expect(parseVisibility("secret")).toBe("all");
  });
});
