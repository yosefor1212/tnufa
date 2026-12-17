/** Basic financial tracking (stage 3 part 2). Pure: money is kept in agorot (integers). */

export type FinanceKind = "income" | "expense";

export type FinanceLike = { kind: FinanceKind; amount_agorot: number; occurred_on: string };

export const MAX_AGOROT = 100_000_000_000;

/**
 * "1,250.50" / "1250" / "₪300" → agorot. Anything that is not a positive amount with at most two
 * decimals (or too large) → null.
 */
export function parseAmount(raw: string): number | null {
  const cleaned = raw.replace(/[\s₪,]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, fraction = ""] = cleaned.split(".");
  const agorot = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return agorot > 0 && agorot <= MAX_AGOROT ? agorot : null;
}

/** 125050 → "1,250.5" (no trailing zeros), without a currency sign. */
export function formatAmount(agorot: number): string {
  return (agorot / 100).toLocaleString("he-IL", { maximumFractionDigits: 2 });
}

export type FinanceSummary = { income: number; expense: number; balance: number };

export function summarize(entries: readonly FinanceLike[]): FinanceSummary {
  let income = 0;
  let expense = 0;
  for (const e of entries) {
    if (e.kind === "income") income += e.amount_agorot;
    else expense += e.amount_agorot;
  }
  return { income, expense, balance: income - expense };
}

/** "YYYY-MM" of a local date. */
export const monthOf = (date: string) => date.slice(0, 7);

/** Per month, newest first. */
export function byMonth(entries: readonly FinanceLike[]): ({ month: string } & FinanceSummary)[] {
  const months = [...new Set(entries.map((e) => monthOf(e.occurred_on)))].sort().reverse();
  return months.map((month) => ({
    month,
    ...summarize(entries.filter((e) => monthOf(e.occurred_on) === month)),
  }));
}
