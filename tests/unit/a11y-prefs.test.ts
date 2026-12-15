import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS,
  EARLY_SCRIPT,
  classesFor,
  isDefault,
  parsePrefs,
} from "@/features/accessibility/prefs";

describe("accessibility settings (9f)", () => {
  it("reads only known settings, with safe defaults", () => {
    expect(parsePrefs(null)).toBeNull();
    expect(parsePrefs("x")).toBeNull();
    expect(parsePrefs([])).toBeNull();
    expect(parsePrefs({})).toEqual(DEFAULT_PREFS);
    expect(parsePrefs({ text: 2, contrast: true, links: "yes", evil: 1 })).toEqual({
      ...DEFAULT_PREFS,
      text: 2,
      contrast: true,
    });
    expect(parsePrefs({ text: 7 })?.text).toBe(0);
  });

  it("classes on <html>", () => {
    expect(classesFor(DEFAULT_PREFS)).toEqual([]);
    expect(isDefault(DEFAULT_PREFS)).toBe(true);
    expect(classesFor({ ...DEFAULT_PREFS, text: 1, noMotion: true, spacing: true })).toEqual([
      "a11y-text-1",
      "a11y-no-motion",
      "a11y-spacing",
    ]);
  });

  it("the early script applies the saved settings, and survives bad data", () => {
    const run = (stored: string | null) => {
      const list = new Set<string>();
      const fake = {
        localStorage: { getItem: () => stored },
        document: { documentElement: { classList: { add: (c: string) => list.add(c) } } },
      };
      new Function("localStorage", "document", EARLY_SCRIPT)(fake.localStorage, fake.document);
      return [...list];
    };
    expect(run(JSON.stringify({ text: 2, links: true }))).toEqual(["a11y-text-2", "a11y-links"]);
    expect(run(null)).toEqual([]);
    expect(run("{broken")).toEqual([]);
  });
});
