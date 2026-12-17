import { describe, expect, it } from "vitest";
import { MAX_PROPOSALS, parseProposals, toProposal } from "@/lib/ai/proposals";
import { AI_LIMIT_FREE, AI_LIMIT_PAID, aiMonthlyLimit } from "@/lib/ai/quota";

const ID = "11111111-1111-4111-8111-111111111111";
const ID2 = "22222222-2222-4222-8222-222222222222";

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

  it("knows no kind besides ideas, tasks and the three changes to an existing task", () => {
    for (const kind of ["update", "archive", "move"]) {
      expect(toProposal({ kind, name: "x", title: "x", taskId: ID })).toBeNull();
    }
    // a change without a real task id is dropped
    for (const kind of ["delete", "complete", "rename"]) {
      expect(toProposal({ kind, taskId: "1", newTitle: "x" })).toBeNull();
    }
  });

  it("points the model at existing tasks only by number, resolved here to the real task", () => {
    const known = [
      { id: ID, title: "לשלם חשבונית" },
      { id: ID2, title: "להתקשר ללקוח" },
    ];
    const raw = JSON.stringify({
      proposals: [
        { kind: "complete", ref: 1 },
        { kind: "delete", ref: 2 },
        { kind: "rename", ref: 2, newTitle: "לחזור ללקוח" },
        { kind: "delete", ref: 3 }, // not in the list
        { kind: "delete", ref: 0 },
        { kind: "delete", taskId: ID }, // the model cannot name an id itself
        { kind: "rename", ref: 1, newTitle: "  " },
      ],
    });
    expect(parseProposals(raw, known)).toEqual([
      { kind: "complete", taskId: ID, taskTitle: "לשלם חשבונית" },
      { kind: "delete", taskId: ID2, taskTitle: "להתקשר ללקוח" },
      { kind: "rename", taskId: ID2, taskTitle: "להתקשר ללקוח", newTitle: "לחזור ללקוח" },
    ]);
    // with no task list given, no change can be proposed at all
    expect(parseProposals(raw)).toEqual([]);
  });

  it("reads back an approved change from the browser (id, titles trimmed)", () => {
    expect(toProposal({ kind: "delete", taskId: ID, taskTitle: "  א  " })).toEqual({
      kind: "delete",
      taskId: ID,
      taskTitle: "א",
    });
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
