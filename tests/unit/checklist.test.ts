import { describe, expect, it } from "vitest";
import {
  applyChecklistOp,
  checklistProgress,
  parseChecklist,
  resetChecklist,
  type ChecklistEntry,
} from "@/lib/planning";

const list: ChecklistEntry[] = [
  { id: "a", title: "אחד", done: true },
  { id: "b", title: "שתיים", done: false },
];

describe("checklist", () => {
  it("parses the stored value, and knows when the column is missing", () => {
    expect(parseChecklist(undefined)).toBeNull();
    expect(parseChecklist(null)).toEqual([]);
    expect(parseChecklist([{ id: "a", title: "x", done: 1 }, { title: "no id" }, 3])).toEqual([
      { id: "a", title: "x", done: false },
    ]);
  });

  it("counts and resets", () => {
    expect(checklistProgress(list)).toEqual({ done: 1, total: 2 });
    expect(checklistProgress(resetChecklist(list))).toEqual({ done: 0, total: 2 });
  });

  it("applies changes like the database does", () => {
    expect(
      applyChecklistOp(list, { op: "toggle", id: "b", done: true }).map((e) => e.done),
    ).toEqual([true, true]);
    expect(applyChecklistOp(list, { op: "rename", id: "a", title: "1" })[0].title).toBe("1");
    expect(applyChecklistOp(list, { op: "remove", id: "a" })).toHaveLength(1);
    const added = applyChecklistOp(list, { op: "add", title: "שלוש" });
    expect(added[2]).toMatchObject({ title: "שלוש", done: false });
    expect(added[2].id.startsWith("new-")).toBe(true);
  });
});
