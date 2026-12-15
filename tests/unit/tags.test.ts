import { describe, expect, it } from "vitest";
import { filtersToQuery, parseItemFilters } from "@/features/items/filters";
import { allTags, parseTags } from "@/features/items/tags";

describe("tags (12ג)", () => {
  it("splits, cleans and removes duplicates", () => {
    expect(parseTags(" אונליין, #משפחה ,, אונליין,  שיווק   דיגיטלי ")).toEqual({
      tags: ["אונליין", "משפחה", "שיווק דיגיטלי"],
    });
    expect(parseTags("")).toEqual({ tags: [] });
  });

  it("limits count and length", () => {
    expect(parseTags(Array.from({ length: 11 }, (_, i) => `t${i}`).join(","))).toEqual({
      error: "tooMany",
    });
    expect(parseTags("x".repeat(31))).toEqual({ error: "tooLong" });
  });

  it("lists tags by use", () => {
    expect(allTags([["ב", "א"], ["א"], undefined])).toEqual(["א", "ב"]);
  });
});

describe("filters in the URL", () => {
  it("round-trips through a saved query", () => {
    const f = parseItemFilters({
      q: "מתכון",
      type: "idea",
      tag: "#אונליין",
      sort: "score",
      x: "1",
    });
    expect(f.tag).toBe("אונליין");
    const query = filtersToQuery(f);
    expect(query).toBe(
      "q=%D7%9E%D7%AA%D7%9B%D7%95%D7%9F&type=idea&tag=%D7%90%D7%95%D7%A0%D7%9C%D7%99%D7%99%D7%9F&sort=score",
    );
    expect(parseItemFilters(Object.fromEntries(new URLSearchParams(query)))).toEqual(f);
    expect(filtersToQuery(parseItemFilters({}))).toBe("");
  });
});
