import { describe, expect, it } from "vitest";
import { parseTags } from "@/features/items/tags";
import {
  BUILTIN,
  builtinOptions,
  parsePayload,
  parseTemplateRef,
} from "@/features/templates/payload";

describe("templates (12ה)", () => {
  it("built-in templates are valid as they are", () => {
    for (const tpl of Object.values(BUILTIN)) {
      const p = parsePayload(tpl);
      expect(p.tasks).toHaveLength(tpl.tasks.length);
      expect(parseTags((tpl.tags ?? []).join(","))).toEqual({ tags: tpl.tags });
      for (const t of p.tasks) expect(t.checklist!.length).toBeLessThanOrEqual(50);
    }
    expect(builtinOptions().map((o) => o.value)).toContain("b:launch");
  });

  it("drops what a template may not hold", () => {
    const p = parsePayload({
      description: "  ",
      tags: ["טוב", "a,b", "#x", 3],
      tasks: [
        { title: "  " },
        { title: "x", urgency: "huge", duration_min: 2, kind: "party", checklist: ["a", "", 4] },
        "nope",
      ],
      evil: true,
    });
    expect(p).toEqual({
      description: null,
      tags: ["טוב"],
      tasks: [{ title: "x", urgency: null, duration_min: null, kind: "task", checklist: ["a"] }],
    });
    expect(parsePayload(null).tasks).toEqual([]);
  });

  it("reads template references", () => {
    expect(parseTemplateRef("b:event")).toEqual({ builtin: "event" });
    expect(parseTemplateRef("b:nope")).toBeNull();
    expect(parseTemplateRef("u:00000000-0000-4000-8000-000000000000")).toEqual({
      id: "00000000-0000-4000-8000-000000000000",
    });
    expect(parseTemplateRef("u:1; drop")).toBeNull();
  });
});
