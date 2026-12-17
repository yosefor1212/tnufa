import { describe, expect, it } from "vitest";
import { MAX_PROPOSALS, parseProposals, toProposal } from "@/lib/ai/proposals";
import { AI_LIMIT_FREE, AI_LIMIT_PAID, aiMonthlyLimit } from "@/lib/ai/quota";

describe("AI proposals", () => {
  it("reads a clean answer", () => {
    const raw = JSON.stringify({
      proposals: [
        { kind: "idea", name: "חנות עוגות" },
        {
          kind: "task",
          title: "לבדוק מחירים",
          item: "חנות עוגות",
          urgency: "urgent",
          day: "2026-12-30",
        },
      ],
    });
    expect(parseProposals(raw)).toEqual([
      { kind: "idea", name: "חנות עוגות" },
      {
        kind: "task",
        title: "לבדוק מחירים",
        item: "חנות עוגות",
        urgency: "urgent",
        day: "2026-12-30",
      },
    ]);
  });

  it("finds the JSON inside prose or a code fence", () => {
    const raw = 'הנה:\n```json\n{"proposals":[{"kind":"idea","name":"א"}]}\n```\nבהצלחה';
    expect(parseProposals(raw)).toEqual([{ kind: "idea", name: "א" }]);
  });

  it("drops anything invalid and never throws on garbage", () => {
    expect(parseProposals("")).toEqual([]);
    expect(parseProposals("not json {")).toEqual([]);
    expect(parseProposals('{"proposals":"x"}')).toEqual([]);
    expect(
      parseProposals(
        JSON.stringify({
          proposals: [
            { kind: "delete", id: "1" },
            { kind: "task", title: "   " },
            { kind: "idea" },
            null,
            "x",
            { kind: "task", title: "תקין", urgency: "now", day: "31/12", item: 5 },
          ],
        }),
      ),
    ).toEqual([{ kind: "task", title: "תקין", item: null, urgency: null, day: null }]);
  });

  it("never proposes deleting or changing: only ideas and tasks exist", () => {
    for (const kind of ["delete", "update", "archive", "rename"]) {
      expect(toProposal({ kind, name: "x", title: "x" })).toBeNull();
    }
  });

  it("limits the number and the length", () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ kind: "idea", name: `רעיון ${i}` }));
    expect(parseProposals(JSON.stringify({ proposals: many }))).toHaveLength(MAX_PROPOSALS);
    expect(toProposal({ kind: "idea", name: "א".repeat(500) })).toEqual({
      kind: "idea",
      name: "א".repeat(120),
    });
  });
});

describe("AI monthly quota", () => {
  const now = new Date("2026-12-17T10:00:00Z");
  it("gives the free plan a small trial and paid plans more", () => {
    expect(aiMonthlyLimit({ plan: "free" }, now)).toBe(AI_LIMIT_FREE);
    expect(aiMonthlyLimit({ plan: "pro" }, now)).toBe(AI_LIMIT_PAID);
    expect(aiMonthlyLimit({ plan: "founder" }, now)).toBe(AI_LIMIT_PAID);
  });
  it("treats the free month as paid", () => {
    expect(aiMonthlyLimit({ plan: "free", trial_ends_at: "2027-01-01T00:00:00Z" }, now)).toBe(
      AI_LIMIT_PAID,
    );
    expect(aiMonthlyLimit({ plan: "free", trial_ends_at: "2026-01-01T00:00:00Z" }, now)).toBe(
      AI_LIMIT_FREE,
    );
  });
});
