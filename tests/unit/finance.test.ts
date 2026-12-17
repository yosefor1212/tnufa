import { describe, expect, it } from "vitest";
import { byMonth, formatAmount, parseAmount, summarize } from "@/features/finance/logic";

describe("finance logic", () => {
  it("reads an amount into agorot", () => {
    expect(parseAmount("1250")).toBe(125000);
    expect(parseAmount("1,250.5")).toBe(125050);
    expect(parseAmount("₪ 300.07")).toBe(30007);
    expect(parseAmount("0.5")).toBe(50);
  });

  it("rejects anything that is not a positive amount with two decimals at most", () => {
    for (const bad of ["", "0", "0.00", "-5", "abc", "1.234", "1e5", "10000000000"]) {
      expect(parseAmount(bad), bad).toBeNull();
    }
  });

  it("formats without trailing zeros", () => {
    expect(formatAmount(125050)).toBe("1,250.5");
    expect(formatAmount(30000)).toBe("300");
  });

  it("sums income, expenses and the balance, which can be negative", () => {
    const entries = [
      { kind: "income", amount_agorot: 10000, occurred_on: "2026-12-01" },
      { kind: "expense", amount_agorot: 25000, occurred_on: "2026-12-05" },
    ] as const;
    expect(summarize(entries)).toEqual({ income: 10000, expense: 25000, balance: -15000 });
  });

  it("groups by month, newest first", () => {
    const entries = [
      { kind: "income", amount_agorot: 100, occurred_on: "2026-11-30" },
      { kind: "expense", amount_agorot: 40, occurred_on: "2026-12-02" },
      { kind: "income", amount_agorot: 60, occurred_on: "2026-12-03" },
    ] as const;
    expect(byMonth(entries)).toEqual([
      { month: "2026-12", income: 60, expense: 40, balance: 20 },
      { month: "2026-11", income: 100, expense: 0, balance: 100 },
    ]);
  });
});
