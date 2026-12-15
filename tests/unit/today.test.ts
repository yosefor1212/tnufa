import { describe, expect, it } from "vitest";
import {
  buildOverdueTasks,
  buildPickerTasks,
  buildTodayList,
  isMineOrUnassigned,
  withPlannedTasks,
} from "@/features/today/logic";
import type { TaskRow } from "@/types/database";

const TZ = "Asia/Jerusalem";

function task(id: string, over: Partial<TaskRow> = {}): TaskRow {
  return {
    id,
    item_id: "i1",
    title: `משימה ${id}`,
    assignee_id: null,
    status: "open",
    completed_at: null,
    completed_by: null,
    created_by: "u1",
    due_on: null,
    urgency: null,
    scheduled_on: null,
    scheduled_at: null,
    duration_min: null,
    remind: null,
    remind_user_id: null,
    reminded_at: null,
    created_at: "2026-12-01T08:00:00Z",
    ...over,
  };
}

const items = [
  { id: "i1", name: "בול בקטע", archived_at: null, shared: false, canPick: true },
  { id: "i2", name: "ארכיון", archived_at: "2026-12-10T00:00:00Z", shared: false, canPick: true },
  { id: "i3", name: "משותף", archived_at: null, shared: true, canPick: true },
  { id: "i4", name: "צפייה בלבד", archived_at: null, shared: true, canPick: false },
];

describe("buildTodayList", () => {
  it("keeps an open task picked yesterday, with the original date (acceptance test 4)", () => {
    const { open } = buildTodayList(
      [{ task_id: "t1", selected_on: "2026-12-13" }],
      [task("t1")],
      items,
      {},
      "2026-12-14",
      TZ,
    );
    expect(open).toHaveLength(1);
    expect(open[0]?.selectedOn).toBe("2026-12-13");
  });

  it("shows a task completed at 23:30 Israel time on that day only (acceptance test 5)", () => {
    // 23:30 in Israel on 14.12 = 21:30 UTC
    const done = task("t1", { status: "done", completed_at: "2026-12-14T21:30:00Z" });
    const sel = [{ task_id: "t1", selected_on: "2026-12-14" }];
    expect(buildTodayList(sel, [done], items, {}, "2026-12-14", TZ).done).toHaveLength(1);
    expect(buildTodayList(sel, [done], items, {}, "2026-12-15", TZ).done).toHaveLength(0);
  });

  it("hides tasks of archived items and orders open tasks by pick date", () => {
    const { open } = buildTodayList(
      [
        { task_id: "a", selected_on: "2026-12-14" },
        { task_id: "b", selected_on: "2026-12-12" },
        { task_id: "c", selected_on: "2026-12-10" },
      ],
      [task("a"), task("b"), task("c", { item_id: "i2" })],
      items,
      {},
      "2026-12-14",
      TZ,
    );
    expect(open.map((e) => e.task.id)).toEqual(["b", "a"]);
  });

  it("shows the assignee only in shared items", () => {
    const { open } = buildTodayList(
      [
        { task_id: "a", selected_on: "2026-12-14" },
        { task_id: "b", selected_on: "2026-12-14" },
      ],
      [task("a", { assignee_id: "u2" }), task("b", { item_id: "i3", assignee_id: "u2" })],
      items,
      { u2: "דנה" },
      "2026-12-14",
      TZ,
    );
    expect(open.find((e) => e.task.id === "a")?.assigneeName).toBeNull();
    expect(open.find((e) => e.task.id === "b")?.assigneeName).toBe("דנה");
  });
});

describe("buildPickerTasks", () => {
  it("lists open tasks not yet selected, outside the archive, in items I can edit", () => {
    const picker = buildPickerTasks(
      [
        task("a"),
        task("b"),
        task("c", { status: "done", completed_at: "2026-12-14T08:00:00Z" }),
        task("d", { item_id: "i2" }),
        task("e", { item_id: "i4" }),
      ],
      items,
      new Set(["b"]),
    );
    expect(picker.map((t) => t.id)).toEqual(["a"]);
  });

  it("default filter: mine or unassigned", () => {
    const base = {
      id: "x",
      title: "",
      itemId: "i1",
      itemName: "",
      dueOn: null,
      urgency: null,
      durationMin: null,
    };
    expect(isMineOrUnassigned({ ...base, assigneeId: null }, "u1")).toBe(true);
    expect(isMineOrUnassigned({ ...base, assigneeId: "u1" }, "u1")).toBe(true);
    expect(isMineOrUnassigned({ ...base, assigneeId: "u2" }, "u1")).toBe(false);
  });
});

describe("buildOverdueTasks", () => {
  it("lists open tasks past their due date, mine or unassigned, oldest first", () => {
    const picker = buildPickerTasks(
      [
        task("late", { due_on: "2026-12-10" }),
        task("later", { due_on: "2026-12-12" }),
        task("today", { due_on: "2026-12-14" }),
        task("none"),
        task("other", { due_on: "2026-12-01", assignee_id: "u2" }),
      ],
      items,
      new Set(),
    );
    const overdue = buildOverdueTasks(picker, "u1", "2026-12-14");
    expect(overdue.map((t) => t.id)).toEqual(["late", "later"]);
  });
});

describe("planned tasks and order (stage 9a)", () => {
  const today = "2026-12-16";
  it("tasks planned for today or earlier join the list; not someone else's, not future", () => {
    const tasks = [
      task("mine", { scheduled_on: today }),
      task("late", { scheduled_on: "2026-12-14" }),
      task("future", { scheduled_on: "2026-12-17" }),
      task("other", { scheduled_on: today, assignee_id: "u2" }),
      task("viewer", { scheduled_on: today, item_id: "i4" }),
      task("picked", { scheduled_on: today }),
    ];
    const sel = withPlannedTasks(
      [{ task_id: "picked", selected_on: "2026-12-10" }],
      tasks,
      items,
      "u1",
      today,
    );
    expect(sel.map((s) => s.task_id).sort()).toEqual(["late", "mine", "picked"]);
    expect(sel.find((s) => s.task_id === "late")?.selected_on).toBe("2026-12-14");
  });

  it("orders by urgency, then the hour", () => {
    const tasks = [
      task("general", { urgency: "general" }),
      task("none-late", { scheduled_on: today, scheduled_at: "16:00:00" }),
      task("urgent-noon", { urgency: "urgent", scheduled_on: today, scheduled_at: "12:00:00" }),
      task("urgent-morning", { urgency: "urgent", scheduled_on: today, scheduled_at: "08:30:00" }),
      task("medium", { urgency: "medium" }),
      task("none-early", { scheduled_on: today, scheduled_at: "09:00:00" }),
    ];
    const sel = tasks.map((t) => ({ task_id: t.id, selected_on: today }));
    const { open } = buildTodayList(sel, tasks, items, {}, today, TZ);
    expect(open.map((e) => e.task.id)).toEqual([
      "urgent-morning",
      "urgent-noon",
      "medium",
      "none-early",
      "none-late",
      "general",
    ]);
  });
});
