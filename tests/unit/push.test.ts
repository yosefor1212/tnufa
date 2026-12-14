import { describe, expect, it } from "vitest";
import {
  morningMessage,
  morningTasks,
  newlyOverdue,
  overdueMessage,
  type DailyTask,
} from "@/features/push/messages";

const me = "u1";
const task = (id: string, over: Partial<DailyTask> = {}): DailyTask => ({
  id,
  title: `משימה ${id}`,
  status: "open",
  assignee_id: null,
  due_on: null,
  ...over,
});

describe("morning notification (stage 8f)", () => {
  it("my today list first, then open tasks due today that are mine or unassigned", () => {
    const tasks = [
      task("due", { due_on: "2026-12-18" }),
      task("picked"),
      task("other", { due_on: "2026-12-18", assignee_id: "u2" }),
      task("done", { status: "done" }),
      task("later", { due_on: "2026-12-19" }),
    ];
    const list = morningTasks(tasks, new Set(["picked", "done"]), me, "2026-12-18");
    expect(list.map((t) => t.id)).toEqual(["picked", "due"]);
  });

  it("no tasks = no notification; long lists are shortened", () => {
    expect(morningMessage([])).toBeNull();
    const m = morningMessage(["1", "2", "3", "4", "5"].map((id) => task(id)));
    expect(m).toEqual({
      title: "בוקר טוב! המשימות להיום",
      body: "משימה 1 · משימה 2 · משימה 3 ועוד 2",
      url: "/today",
      tag: "morning",
    });
  });
});

describe("overdue notification", () => {
  it("announces each task once: the day after its due date", () => {
    const tasks = [
      task("yesterday", { due_on: "2026-12-17" }),
      task("older", { due_on: "2026-12-10" }),
      task("today", { due_on: "2026-12-18" }),
      task("theirs", { due_on: "2026-12-17", assignee_id: "u2" }),
      task("closed", { due_on: "2026-12-17", status: "done" }),
    ];
    expect(newlyOverdue(tasks, me, "2026-12-18").map((t) => t.id)).toEqual(["yesterday"]);
  });

  it("singular and plural titles", () => {
    expect(overdueMessage([task("a")])?.title).toBe("תאריך היעד של משימה עבר");
    expect(overdueMessage([task("a"), task("b")])?.title).toBe("תאריך היעד של 2 משימות עבר");
    expect(overdueMessage([])).toBeNull();
  });
});
