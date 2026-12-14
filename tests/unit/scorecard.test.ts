import { describe, expect, it } from "vitest";
import {
  compareByScore,
  parseScore,
  scorecard,
  type ScoreFields,
} from "@/features/items/scorecard";

const blank: ScoreFields = {
  score_need: null,
  score_payer: null,
  score_cost: null,
  score_profit: null,
  score_edge: null,
  score_scale: null,
  score_independence: null,
};
const full = (n: number): ScoreFields =>
  Object.fromEntries(Object.keys(blank).map((k) => [k, n])) as ScoreFields;

describe("scorecard", () => {
  it("totals only when all 7 are answered", () => {
    expect(scorecard(full(4)).total).toBe(28);
    expect(scorecard({ ...full(4), score_edge: null })).toMatchObject({ total: null, answered: 6 });
    expect(scorecard(blank)).toMatchObject({ total: null, answered: 0 });
  });

  it("strengths (4–5) strongest first, weaknesses (1–2) weakest first", () => {
    const c = scorecard({
      ...full(3),
      score_need: 5,
      score_payer: 4,
      score_cost: 1,
      score_scale: 2,
    });
    expect(c.strengths).toEqual(["need", "payer"]);
    expect(c.weaknesses).toEqual(["cost", "scale"]);
  });

  it("sorts full scorecards by total, then partial, then unscored", () => {
    const items = [blank, full(2), { ...blank, score_need: 5 }, full(5)];
    const sorted = [...items].sort(compareByScore);
    expect(sorted).toEqual([full(5), full(2), { ...blank, score_need: 5 }, blank]);
  });

  it("parses form values", () => {
    expect(parseScore("")).toBeNull();
    expect(parseScore("3")).toBe(3);
    expect(parseScore("6")).toBeUndefined();
    expect(parseScore("2.5")).toBeUndefined();
  });
});
