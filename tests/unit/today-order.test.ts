import { describe, expect, it } from "vitest";
import { buildTodayList, type ItemLite } from "@/features/today/logic";
import { daySummary } from "@/features/today/day-view";
import type { TaskRow } from "@/types/database";

const TZ = "Asia/Jerusalem";

const task = (id: string, item_id: string, over: Partial<TaskRow> = {}): TaskRow =>
  ({
    id,
    item_id,
    title: `משימה ${id}`,
    assignee_id: null,
    status: "open",
    completed_at: null,
    urgency: null,
    scheduled_at: null,
    duration_min: null,
    created_at: "2026-12-01T08:00:00Z",
    ...over,
  }) as TaskRow;

const item = (id: string, over: Partial<ItemLite> = {}): ItemLite => ({
  id,
  name: `פריט ${id}`,
  archived_at: null,
  shared: false,
  canPick: true,
  ...over,
});

const sel = (id: string, position?: number) => ({
  task_id: id,
  selected_on: "2026-12-14",
  position: position ?? null,
});

const order = (r: ReturnType<typeof buildTodayList>) => r.open.map((e) => e.task.id);

describe("today order: urgency, item importance, manual order", () => {
  it("within the same urgency, a task of an item in focus comes first, then by my item order", () => {
    const items = [
      item("a", { rank: 2 }),
      item("b", { rank: 1 }),
      item("c", { inFocus: true, rank: 9 }),
      item("d"),
    ];
    const tasks = [task("ta", "a"), task("tb", "b"), task("tc", "c"), task("td", "d")];
    const r = buildTodayList(
      ["ta", "tb", "tc", "td"].map((id) => sel(id)),
      tasks,
      items,
      {},
      "2026-12-14",
      TZ,
    );
    expect(order(r)).toEqual(["tc", "tb", "ta", "td"]);
  });

  it("the task's own urgency still beats the importance of its item", () => {
    const items = [item("a", { rank: 1 }), item("b", { rank: 5 })];
    const tasks = [task("ta", "a", { urgency: "general" }), task("tb", "b", { urgency: "urgent" })];
    const r = buildTodayList([sel("ta"), sel("tb")], tasks, items, {}, "2026-12-14", TZ);
    expect(order(r)).toEqual(["tb", "ta"]);
  });

  it("my manual order beats everything, and unplaced tasks follow", () => {
    const items = [item("a", { rank: 1 }), item("b", { rank: 2 })];
    const tasks = [task("t1", "a", { urgency: "urgent" }), task("t2", "b"), task("t3", "a")];
    const r = buildTodayList(
      [sel("t1"), sel("t2", 0), sel("t3", 1)],
      tasks,
      items,
      {},
      "2026-12-14",
      TZ,
    );
    expect(order(r)).toEqual(["t2", "t3", "t1"]);
  });
});

describe("daySummary", () => {
  it("adds up what is left, the time, the items and the top item", () => {
    const items = [item("a", { rank: 2 }), item("b", { rank: 1 })];
    const tasks = [
      task("t1", "a", { duration_min: 30 }),
      task("t2", "b", { duration_min: 45 }),
      task("t3", "b"),
      task("t4", "a", { status: "done", completed_at: "2026-12-14T08:00:00Z" }),
    ];
    const r = buildTodayList(
      ["t1", "t2", "t3", "t4"].map((id) => sel(id)),
      tasks,
      items,
      {},
      "2026-12-14",
      TZ,
    );
    expect(daySummary(r.open, r.done, 2)).toEqual({
      remaining: 3,
      done: 1,
      minutes: 75,
      items: 2,
      overdue: 2,
      topItem: "פריט b",
    });
  });

  it("names no top item when none was ranked", () => {
    const r = buildTodayList([sel("t1")], [task("t1", "a")], [item("a")], {}, "2026-12-14", TZ);
    expect(daySummary(r.open, r.done, 0).topItem).toBeNull();
  });
});
