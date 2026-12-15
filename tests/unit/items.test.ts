import { describe, expect, it } from "vitest";
import { applyItemFilters, parseItemFilters } from "@/features/items/filters";
import { describeEvent, actorName, type HistoryContext } from "@/features/items/history";
import { splitLinks } from "@/features/items/linkify";
import type { ItemListEntry } from "@/features/items/types";
import type { ItemEventRow, ItemRow } from "@/types/database";

const baseItem: ItemRow = {
  id: "1",
  owner_id: "u1",
  name: "בול בקטע",
  type: "idea",
  parked: false,
  stage: "idea",
  is_paused: false,
  description: null,
  notes: null,
  next_task_id: null,
  goal_text: null,
  goal_target: null,
  goal_current: null,
  goal_unit: null,
  goal_due_on: null,
  goal_note: null,
  score_need: null,
  score_payer: null,
  score_cost: null,
  score_profit: null,
  score_edge: null,
  score_scale: null,
  score_independence: null,
  scored_at: null,
  archived_at: null,
  stage_changed_at: "",
  created_at: "",
  updated_at: "",
};
const entry = (patch: Partial<ItemRow>, isShared = false): ItemListEntry => ({
  item: { ...baseItem, ...patch },
  role: "owner",
  isShared,
  doneCount: 0,
  totalCount: 0,
  nextTaskTitle: null,
  isStuck: false,
  stuckDays: 14,
  goal: null,
});

describe("item filters", () => {
  const entries = [
    entry({ id: "a", name: "בול בקטע", type: "business", stage: "active" }),
    entry({ id: "b", name: "אפליקציית מתכונים", stage: "validating", is_paused: true }),
    entry({ id: "c", name: "סדנאות", stage: "building" }, true),
  ];
  const ids = (params: Record<string, string>) =>
    applyItemFilters(entries, parseItemFilters(params)).map((e) => e.item.id);

  it("searches by name", () => expect(ids({ q: "מתכון" })).toEqual(["b"]));
  it("filters by type and stage", () => {
    expect(ids({ type: "business" })).toEqual(["a"]);
    expect(ids({ stage: "building" })).toEqual(["c"]);
  });
  it("filters paused and shared", () => {
    expect(ids({ status: "paused" })).toEqual(["b"]);
    expect(ids({ status: "active" })).toEqual(["a", "c"]);
    expect(ids({ own: "shared" })).toEqual(["c"]);
    expect(ids({ own: "personal" })).toEqual(["a", "b"]);
  });
  it("ignores unknown values", () => {
    expect(ids({ type: "hack", stage: "x" })).toEqual(["a", "b", "c"]);
    expect(parseItemFilters({ view: "archive" }).archive).toBe(true);
  });
});

describe("links in notes", () => {
  it("turns URLs into links, without trailing punctuation", () => {
    const parts = splitLinks("ראו https://example.com/a?b=1. וגם www.test.co.il");
    expect(parts).toEqual([
      { kind: "text", value: "ראו " },
      { kind: "link", value: "https://example.com/a?b=1", href: "https://example.com/a?b=1" },
      { kind: "text", value: ". וגם " },
      { kind: "link", value: "www.test.co.il", href: "https://www.test.co.il" },
    ]);
  });
  it("leaves plain text alone and never makes javascript: links", () => {
    expect(splitLinks("javascript:alert(1)")).toEqual([
      { kind: "text", value: "javascript:alert(1)" },
    ]);
  });
});

describe("history sentences", () => {
  const ctx: HistoryContext = {
    names: { u2: "דנה" },
    taskTitles: { t1: "לבנות אתר" },
    currentUserId: "u1",
  };
  const ev = (patch: Partial<ItemEventRow>): ItemEventRow => ({
    id: "e",
    item_id: "1",
    kind: "create",
    from_value: null,
    to_value: null,
    task_id: null,
    user_id: "u2",
    target_name: null,
    created_at: "",
    ...patch,
  });

  it("describes stage, type and pause in Hebrew", () => {
    expect(
      describeEvent(ev({ kind: "stage", from_value: "idea", to_value: "validating" }), ctx),
    ).toBe('שינוי שלב: מ"רעיון" ל"בבדיקה"');
    expect(
      describeEvent(ev({ kind: "type", from_value: "idea", to_value: "business" }), ctx),
    ).toContain("עסק");
    expect(describeEvent(ev({ kind: "pause", from_value: "building" }), ctx)).toContain("בהקמה");
  });

  it("describes task actions", () => {
    expect(describeEvent(ev({ kind: "task_complete", to_value: "לבנות אתר" }), ctx)).toBe(
      'השלמת משימה: "לבנות אתר"',
    );
    expect(describeEvent(ev({ kind: "task_reopen", to_value: "לבנות אתר" }), ctx)).toContain(
      "ביטול השלמה",
    );
    expect(describeEvent(ev({ kind: "task_assign", task_id: "t1", to_value: "u2" }), ctx)).toBe(
      'אחראי למשימה "לבנות אתר": דנה',
    );
    expect(
      describeEvent(ev({ kind: "task_assign", task_id: "t1", to_value: null }), ctx),
    ).toContain("הסרת אחראי");
  });

  it("describes sharing events", () => {
    expect(
      describeEvent(ev({ kind: "invite", from_value: "editor", to_value: "a@b.co" }), ctx),
    ).toBe("הזמנה של a@b.co (עורך/ת)");
    expect(
      describeEvent(ev({ kind: "member_join", to_value: "viewer", target_name: "דנה" }), ctx),
    ).toBe("דנה הצטרף/ה לפריט (צופה)");
    expect(
      describeEvent(
        ev({ kind: "member_role", from_value: "viewer", to_value: "editor", target_name: "דנה" }),
        ctx,
      ),
    ).toBe('שינוי הרשאה של דנה: מ"צופה" ל"עורך/ת"');
    expect(describeEvent(ev({ kind: "member_remove", target_name: "דנה" }), ctx)).toBe(
      "הסרת דנה מהפריט",
    );
  });

  it("names the actor", () => {
    expect(actorName("u1", ctx)).toBe("את/ה");
    expect(actorName("u2", ctx)).toBe("דנה");
    expect(actorName("gone", ctx)).toBe("משתתף לשעבר");
  });
});
