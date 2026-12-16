import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { LEGACY_REDIRECTS } from "@/lib/legacy-redirects";

/*
 * 17ט: no internal link in the code leads to a 404. Every path written as a string in src/
 * ("/settings", "/items/board"...) must be a real route (a page or a route handler under
 * src/app, dynamic segments match anything) or a legacy address that redirects. The e2e crawl
 * (tests/e2e/links.spec.ts) then checks the links that are really on each screen.
 */
const SRC = join(process.cwd(), "src");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

/** "(app)/items/[id]/page.tsx" → ["items", "[id]"] (route groups are not part of the address). */
function routes(): string[][] {
  return walk(join(SRC, "app"))
    .filter((f) => /\/(page\.tsx|route\.ts)$/.test(f))
    .map((f) =>
      relative(join(SRC, "app"), f)
        .split("/")
        .slice(0, -1)
        .filter((s) => !(s.startsWith("(") && s.endsWith(")"))),
    );
}

function matches(route: string[], parts: string[]): boolean {
  return (
    route.length === parts.length &&
    route.every((seg, i) => seg.startsWith("[") || seg === parts[i])
  );
}

const ROUTES = routes();
const exists = (path: string) => {
  const parts = path.split("/").filter(Boolean);
  return ROUTES.some((r) => matches(r, parts));
};

describe("internal links (17ט)", () => {
  it("every path written in the code is a real route", () => {
    const found = new Set<string>();
    const own = join(SRC, "lib", "legacy-redirects.ts");
    for (const file of walk(SRC).filter((f) => /\.tsx?$/.test(f) && f !== own)) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/["'`](\/[a-z][a-z0-9\-/]*)(?:[?#][^"'`]*)?["'`]/g)) {
        found.add(m[1]!);
      }
    }
    // a prefix used with startsWith ("/auth", "/legal") is fine when routes live under it
    const isPrefix = (p: string) => ROUTES.some((r) => r[0] === p.split("/")[1] && r.length > 1);
    const broken = [...found].filter((p) => !exists(p) && !isPrefix(p));
    expect(broken, `routes that do not exist: ${broken.join(", ")}`).toEqual([]);
    expect(found.size).toBeGreaterThan(20); // the scan really found the links
  });

  it("every legacy address leads to a real route", () => {
    for (const [from, to] of LEGACY_REDIRECTS) {
      expect(exists(to.split("?")[0]!), `${from} → ${to}`).toBe(true);
      expect(exists(from), `${from} is a real route now: no redirect needed`).toBe(false);
    }
  });
});
