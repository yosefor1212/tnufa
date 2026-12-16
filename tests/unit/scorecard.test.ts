import { describe, expect, it } from "vitest";
import {
  answerIndex,
  compareByScore,
  parseScore,
  scoreOf35,
  scorecard,
  verdictOf,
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

describe("17ז: feasibility out of 100", () => {
  it("scores from 4 answers on: the average answer, 1 → 0 and 5 → 100", () => {
    expect(scorecard(full(5)).score).toBe(100);
    expect(scorecard(full(1)).score).toBe(0);
    expect(scorecard(full(4)).score).toBe(75);
    const six = {
      ...full(4),
      score_edge: null,
      score_need: 5,
      score_cost: 2,
      score_independence: 1,
    };
    expect(scorecard({ ...six, score_scale: 5 }).score).toBe(63); // 21 / 6 = 3.5
    expect(scorecard({ ...blank, score_need: 5, score_payer: 5, score_cost: 5 }).score).toBeNull();
  });

  it("a sentence by the score, and the weakest part for the next step", () => {
    expect([verdictOf(70), verdictOf(69), verdictOf(45), verdictOf(44)]).toEqual([
      "invest",
      "check",
      "check",
      "drop",
    ]);
    expect(scorecard({ ...full(4), score_profit: 2, score_edge: 2 }).weakest).toBe("profit");
    expect(scorecard(full(5)).weakest).toBeNull();
  });

  it("history totals out of 35 show out of 100; old 3s match no word-answer", () => {
    expect(scoreOf35(35)).toBe(100);
    expect(scoreOf35(28)).toBe(75);
    expect(scoreOf35(7)).toBe(0);
    expect([1, 2, 3, 4, 5, null].map(answerIndex)).toEqual([0, 1, null, 2, 3, null]);
  });
});
