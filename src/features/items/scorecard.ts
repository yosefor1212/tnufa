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

/** 17ז: the four answers in words, weakest first, stored as these values (3 = older data). */
export const ANSWER_VALUES = [1, 2, 4, 5] as const;
/** A score out of 100 needs at least this many answers ("לא יודע/ת, דלג" leaves one empty). */
export const MIN_ANSWERS = 4;
export type Verdict = "invest" | "check" | "drop";

export type Scorecard = {
  values: Record<ScoreKey, number | null>;
  answered: number;
  /** Sum out of 35, only when all 7 are answered. */
  total: number | null;
  /** Answered 4–5, strongest first. */
  strengths: ScoreKey[];
  /** Answered 1–2, weakest first. */
  weaknesses: ScoreKey[];
  /** 17ז: out of 100 (the average answer, 1 → 0, 5 → 100), from 4 answers on. */
  score: number | null;
  verdict: Verdict | null;
  /** The weakest answered question (the first one on a tie): the recommended next step. */
  weakest: ScoreKey | null;
};

export function scorecard(item: ScoreFields): Scorecard {
  const values = Object.fromEntries(SCORE_KEYS.map((k) => [k, item[scoreColumn(k)]])) as Record<
    ScoreKey,
    number | null
  >;
  const answered = SCORE_KEYS.filter((k) => values[k] !== null);
  const sum = answered.reduce((acc, k) => acc + (values[k] ?? 0), 0);
  const score =
    answered.length >= MIN_ANSWERS ? Math.round(((sum / answered.length - 1) / 4) * 100) : null;
  const weakest = answered.length
    ? answered.reduce((w, k) => ((values[k] ?? 0) < (values[w] ?? 0) ? k : w))
    : null;
  return {
    score,
    verdict: score === null ? null : verdictOf(score),
    weakest: weakest !== null && (values[weakest] ?? 0) <= 4 ? weakest : null,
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
 * Sort for the list and the ranking: a score out of 100 first (high to low), then fewer than 4
 * answers by their average, then unscored; ties keep the incoming order.
 */
export function compareByScore(a: ScoreFields, b: ScoreFields): number {
  const rank = (i: ScoreFields) => {
    const s = scorecard(i);
    if (s.score !== null) return [2, s.score];
    if (s.answered)
      return [1, Object.values(s.values).reduce<number>((x, v) => x + (v ?? 0), 0) / s.answered];
    return [0, 0];
  };
  const [ga, va] = rank(a);
  const [gb, vb] = rank(b);
  return gb - ga || vb - va;
}

/** 17ז: the decision sentence. */
export function verdictOf(score: number): Verdict {
  return score >= 70 ? "invest" : score >= 45 ? "check" : "drop";
}

/** One answer as a bar: 1 → 0%, 5 → 100%. */
export function percentOf(value: number): number {
  return Math.round(((value - 1) / 4) * 100);
}

/** A history entry stores the sum out of 35 (all 7 answered): the same score out of 100. */
export function scoreOf35(total: number): number {
  return Math.round(((total - SCORE_KEYS.length) / (SCORE_KEYS.length * 4)) * 100);
}

/** Which word-answer an old 1–5 value matches (3 sits between two answers: none). */
export function answerIndex(value: number | null): number | null {
  if (value === null) return null;
  const i = (ANSWER_VALUES as readonly number[]).indexOf(value);
  return i < 0 ? null : i;
}
