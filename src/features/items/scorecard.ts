import type { ItemRow } from "@/types/database";

export const SCORE_KEYS = [
  "need",
  "payer",
  "cost",
  "profit",
  "edge",
  "scale",
  "independence",
] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export const scoreColumn = (key: ScoreKey) => `score_${key}` as const;
export type ScoreFields = Pick<ItemRow, `score_${ScoreKey}`>;

export const MAX_TOTAL = SCORE_KEYS.length * 5;

export type Scorecard = {
  values: Record<ScoreKey, number | null>;
  answered: number;
  /** Sum out of 35, only when all 7 are answered. */
  total: number | null;
  /** Answered 4–5, strongest first. */
  strengths: ScoreKey[];
  /** Answered 1–2, weakest first. */
  weaknesses: ScoreKey[];
};

export function scorecard(item: ScoreFields): Scorecard {
  const values = Object.fromEntries(SCORE_KEYS.map((k) => [k, item[scoreColumn(k)]])) as Record<
    ScoreKey,
    number | null
  >;
  const answered = SCORE_KEYS.filter((k) => values[k] !== null);
  const sum = answered.reduce((acc, k) => acc + (values[k] ?? 0), 0);
  return {
    values,
    answered: answered.length,
    total: answered.length === SCORE_KEYS.length ? sum : null,
    strengths: answered
      .filter((k) => (values[k] ?? 0) >= 4)
      .sort((a, b) => (values[b] ?? 0) - (values[a] ?? 0)),
    weaknesses: answered
      .filter((k) => (values[k] ?? 0) <= 2)
      .sort((a, b) => (values[a] ?? 0) - (values[b] ?? 0)),
  };
}

/** A form value: "" = not answered, 1–5 = the score, anything else = invalid (undefined). */
export function parseScore(raw: string): number | null | undefined {
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;
}

/**
 * Sort for the list and the ranking: full totals first (high to low), then partial
 * scorecards by their average, then unscored; ties keep the incoming order.
 */
export function compareByScore(a: ScoreFields, b: ScoreFields): number {
  const rank = (i: ScoreFields) => {
    const s = scorecard(i);
    if (s.total !== null) return [2, s.total];
    if (s.answered)
      return [1, Object.values(s.values).reduce<number>((x, v) => x + (v ?? 0), 0) / s.answered];
    return [0, 0];
  };
  const [ga, va] = rank(a);
  const [gb, vb] = rank(b);
  return gb - ga || vb - va;
}
