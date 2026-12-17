import { describe, expect, it } from "vitest";
import { buildCeo, type CeoTask } from "@/features/ceo/logic";
import type { ItemRow } from "@/types/database";

const item = (id: string, extra: Partial<ItemRow> = {}) =>
  ({
    id,
    name: `פריט ${id}`,
    is_general: false,
    archived_at: null,
    is_paused: false,
    parked: false,
    ...extra,
  }) as ItemRow;

const task = (id: string, item_id: string, extra: Partial<CeoTask> = {}): CeoTask => ({
  id,
  item_id,
  title: `משימה ${id}`,
  status: "open",
  due_on: null,
  completed_at: null,
  ...extra,
});

const base = { today: "2026-12-20", weekAgo: "2026-12-13T00:00:00.000Z", milestones: [] };

describe("buildCeo", () => {
  it("counts only active items and ignores 'כללי', paused, parked and archived", () => {
    const data = buildCeo({
      ...base,
      items: [
        { item: item("a"), isStuck: false, inFocus: true, goalPercent: 40 },
        {
          item: item("g", { is_general: true }),
          isStuck: false,
          inFocus: false,
          goalPercent: null,
        },
        { item: item("p", { is_paused: true }), isStuck: false, inFocus: false, goalPercent: null },
        { item: item("k", { parked: true }), isStuck: false, inFocus: false, goalPercent: null },
        {
          item: item("r", { archived_at: "2026-01-01" }),
          isStuck: true,
          inFocus: false,
          goalPercent: null,
        },
      ],
      tasks: [task("1", "a"), task("2", "g"), task("3", "p")],
      links: [],
    });
    expect(data.totals.items).toBe(1);
    expect(data.totals.inFocus).toBe(1);
    expect(data.totals.stuck).toBe(0);
    expect(data.totals.open).toBe(1);
  });

  it("counts overdue, waiting, blocked and done this week; cancelled tasks count nowhere", () => {
    const data = buildCeo({
      ...base,
      items: [{ item: item("a"), isStuck: true, inFocus: false, goalPercent: null }],
      tasks: [
        task("late", "a", { due_on: "2026-12-10" }),
        task("fine", "a", { due_on: "2026-12-25" }),
        task("wait", "a", {
          work_state: "waiting",
          waiting_reason: "partner",
          waiting_note: "דנה",
        }),
        task("blocked", "a"),
        task("done-new", "a", { status: "done", completed_at: "2026-12-18T10:00:00.000Z" }),
        task("done-old", "a", { status: "done", completed_at: "2026-11-01T10:00:00.000Z" }),
        task("gone", "a", { status: "cancelled", due_on: "2026-12-01" }),
      ],
      links: [{ task_id: "blocked", depends_on_id: "fine" }],
    });
    expect(data.totals).toMatchObject({
      items: 1,
      stuck: 1,
      open: 4,
      overdue: 1,
      waiting: 1,
      partner: 1,
      blocked: 1,
      doneWeek: 1,
    });
    expect(data.lists.partner.map((d) => d.note)).toEqual(["דנה"]);
    expect(data.lists.overdue.map((d) => d.task.id)).toEqual(["late"]);
    expect(data.lists.waiting[0].note).toBe("דנה");
    expect(data.lists.stuck.map((r) => r.item.id)).toEqual(["a"]);
  });

  it("counts items waiting in parking separately, so a new user does not see nothing", () => {
    const data = buildCeo({
      ...base,
      items: [
        { item: item("k", { parked: true }), isStuck: false, inFocus: false, goalPercent: null },
        {
          item: item("g", { parked: true, is_general: true }),
          isStuck: false,
          inFocus: false,
          goalPercent: null,
        },
      ],
      tasks: [task("1", "k")],
      links: [],
    });
    expect(data.totals.items).toBe(0);
    expect(data.totals.parked).toBe(1);
    expect(data.lists.parked.map((p) => p.item.id)).toEqual(["k"]);
  });

  it("shows the next milestone per item", () => {
    const data = buildCeo({
      ...base,
      items: [{ item: item("a"), isStuck: false, inFocus: false, goalPercent: null }],
      tasks: [],
      links: [],
      milestones: [
        {
          item_id: "a",
          kind: "spec",
          due_on: null,
          done_on: "2026-12-01",
          updated_by: null,
          updated_at: "2026-12-01T00:00:00Z",
        },
      ],
    });
    expect(data.rows[0]).toMatchObject({ milestonesDone: 1, nextMilestone: "setup" });
  });
});
