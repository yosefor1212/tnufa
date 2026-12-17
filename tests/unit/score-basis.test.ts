import { describe, expect, it } from "vitest";
import { basisOf, basisSummary, parseBasis, readBasisForm } from "@/features/items/score-basis";
import type { ScoreKey } from "@/features/items/scorecard";

const none: Record<ScoreKey, number | null> = {
  need: null,
  payer: null,
  cost: null,
  profit: null,
  edge: null,
  scale: null,
  independence: null,
};

describe("score basis", () => {
  it("reads the stored value and drops anything unknown", () => {
    expect(parseBasis(null)).toEqual({});
    expect(parseBasis([])).toEqual({});
    expect(
      parseBasis({
        need: { basis: "verified", note: "  דיברתי עם 5  " },
        payer: { basis: "sure", note: "x" },
        bogus: { basis: "verified", note: "" },
        cost: { basis: "assumption" },
      }),
    ).toEqual({
      need: { basis: "verified", note: "דיברתי עם 5" },
      cost: { basis: "assumption", note: "" },
    });
  });

  it("treats an unmarked answer as an assumption", () => {
    expect(basisOf({}, "need")).toEqual({ basis: "assumption", note: "" });
  });

  it("counts only answered questions", () => {
    const values = { ...none, need: 5, payer: 4, cost: 2 };
    const basis = parseBasis({
      need: { basis: "verified", note: "" },
      edge: { basis: "verified", note: "" },
    });
    expect(basisSummary(values, basis)).toEqual({ answered: 3, verified: 1, assumptions: 2 });
  });

  it("reads the form, skipping unanswered questions and limiting the note", () => {
    const fd = new FormData();
    fd.set("basis_need", "verified");
    fd.set("note_need", "א".repeat(500));
    fd.set("basis_payer", "nonsense");
    fd.set("basis_cost", "verified");
    const out = readBasisForm(fd, { ...none, need: 5, payer: 4 });
    expect(out.need?.basis).toBe("verified");
    expect(out.need?.note).toHaveLength(300);
    expect(out.payer?.basis).toBe("assumption");
    expect(out.cost).toBeUndefined();
  });
});
