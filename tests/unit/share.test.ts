import { describe, expect, it } from "vitest";
import { parseShared, taskTitle } from "@/features/quick-add/share";

describe("share target (15ב)", () => {
  it("title, text and url", () => {
    expect(
      parseShared({ title: "מתכון לעוגה", text: "שווה לנסות", url: "https://example.com/cake" }),
    ).toEqual({
      name: "מתכון לעוגה",
      details: "שווה לנסות\nhttps://example.com/cake",
      url: "https://example.com/cake",
    });
  });

  it("pulls the link out of the text (as many apps send it)", () => {
    expect(parseShared({ text: "רעיון לעסק https://example.com/a?b=1" })).toEqual({
      name: "רעיון לעסק",
      details: "https://example.com/a?b=1",
      url: "https://example.com/a?b=1",
    });
  });

  it("only a link: the site's name", () => {
    expect(parseShared({ url: "https://www.example.co.il/x" })?.name).toBe("example.co.il");
  });

  it("a long first line is cut in the name and kept whole in the details", () => {
    const long = "א".repeat(150);
    const s = parseShared({ text: `${long}\nעוד שורה` })!;
    expect(s.name).toHaveLength(120);
    expect(s.name.endsWith("…")).toBe(true);
    expect(s.details).toBe(`${long}\nעוד שורה`);
  });

  it("nothing shared, or a link that isn't http", () => {
    expect(parseShared({})).toBeNull();
    expect(parseShared({ url: "javascript:alert(1)" })).toBeNull();
    expect(parseShared({ title: ["a", "b"] })).toBeNull();
  });

  it("a task keeps the link at the end of its title when it fits", () => {
    expect(taskTitle("לקרוא", "https://example.com")).toBe("לקרוא https://example.com");
    expect(taskTitle("א".repeat(195), "https://example.com")).toHaveLength(195);
    expect(taskTitle("לקרוא", null)).toBe("לקרוא");
  });
});
