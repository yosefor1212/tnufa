import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * 18 (stage 0): every color lives in the tokens of globals.css. No Tailwind palette class
 * (red-600, amber-50, slate-100...), no arbitrary color class (bg-[#fff]) and no removed token
 * (brand-50/100, idea-*, report-*, lime) anywhere else in src.
 */
const ROOT = join(__dirname, "..", "..", "src");
const SKIP = ["design-preview", "he-design-board", "globals.css"];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (SKIP.some((s) => p.includes(s))) return [];
    return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [];
  });
}

const PALETTE =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const UTIL =
  "bg|text|border|border-[sebtrlxy]|ring|outline|fill|stroke|from|to|via|divide|decoration|accent|shadow|caret|placeholder";
const BAD = [
  new RegExp(`(?<![\\w-])(${UTIL})-(${PALETTE})-\\d{2,3}(?![\\w-])`),
  new RegExp(`(?<![\\w-])(${UTIL})-\\[#[0-9a-fA-F]{3,8}\\]`),
  /(?<![\w-])(bg|text|border|ring|outline|stroke|fill)-(idea|report)-\d+/,
  /(?<![\w-])(bg|text|border|ring|stroke|fill)-lime(?![\w-])/,
  /(?<![\w-])(bg|text|border|ring|stroke|fill)-brand-(50|100)(?![\w-])/,
];

describe("color tokens", () => {
  it("has no palette color outside globals.css", () => {
    const hits: string[] = [];
    for (const file of walk(ROOT)) {
      readFileSync(file, "utf8")
        .split("\n")
        .forEach((line, i) => {
          if (BAD.some((re) => re.test(line)))
            hits.push(`${file.replace(ROOT, "src")}:${i + 1}: ${line.trim()}`);
        });
    }
    expect(hits).toEqual([]);
  });
});
