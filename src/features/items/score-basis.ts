import { SCORE_KEYS, type ScoreKey } from "./scorecard";

/** Stage 3: what an answer rests on. Unmarked answers count as assumptions (the careful default). */
export const BASIS_KINDS = ["verified", "assumption"] as const;
export type BasisKind = (typeof BASIS_KINDS)[number];

export type AnswerBasis = { basis: BasisKind; note: string };
export type ScoreBasis = Partial<Record<ScoreKey, AnswerBasis>>;

export const NOTE_MAX = 300;

/** Reads the stored jsonb (or anything else) into a clean ScoreBasis: unknown keys and shapes are dropped. */
export function parseBasis(raw: unknown): ScoreBasis {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const out: ScoreBasis = {};
  for (const key of SCORE_KEYS) {
    const entry = source[key];
    if (!entry || typeof entry !== "object") continue;
    const { basis, note } = entry as { basis?: unknown; note?: unknown };
    const kind = BASIS_KINDS.find((k) => k === basis);
    if (!kind) continue;
    out[key] = {
      basis: kind,
      note: typeof note === "string" ? note.trim().slice(0, NOTE_MAX) : "",
    };
  }
  return out;
}

export function basisOf(basis: ScoreBasis, key: ScoreKey): AnswerBasis {
  return basis[key] ?? { basis: "assumption", note: "" };
}

export type BasisSummary = { answered: number; verified: number; assumptions: number };

/** How many of the answered questions rest on a verified fact. Only answered questions count. */
export function basisSummary(
  values: Record<ScoreKey, number | null>,
  basis: ScoreBasis,
): BasisSummary {
  const answered = SCORE_KEYS.filter((k) => values[k] !== null);
  const verified = answered.filter((k) => basisOf(basis, k).basis === "verified").length;
  return { answered: answered.length, verified, assumptions: answered.length - verified };
}

/** The form: one `basis_<key>` ("verified" | "assumption") and one `note_<key>` per question. */
export function readBasisForm(fd: FormData, answered: Record<ScoreKey, number | null>): ScoreBasis {
  const out: ScoreBasis = {};
  for (const key of SCORE_KEYS) {
    if (answered[key] === null) continue;
    const kind = BASIS_KINDS.find((k) => k === fd.get(`basis_${key}`)) ?? "assumption";
    const note = String(fd.get(`note_${key}`) ?? "")
      .trim()
      .slice(0, NOTE_MAX);
    out[key] = { basis: kind, note };
  }
  return out;
}
