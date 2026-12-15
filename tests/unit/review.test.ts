import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { planningWeekStart } from "@/lib/dates";
import { buildReview } from "@/features/review/logic";
import { buildWeeklyEmail } from "@/features/review/email";
import { isCronAuthorized } from "@/features/cron/auth";
import type { ReviewItem } from "@/features/review/types";

const item = (id: string, over: Partial<ReviewItem> = {}): ReviewItem => ({
  id,
  name: `פריט ${id}`,
  is_paused: false,
  parked: false,
  archived_at: null,
  role: "owner",
  stuck: false,
  active: true,
  goal: null,
  ...over,
});
const goal = (dueOn: string, overdue: boolean, reached = false) => ({
  text: "10 לקוחות",
  percent: 50,
  current: 5,
  target: 10,
  unit: "",
  dueOn,
  note: null,
  reached,
  overdue,
});
const ev = (item_id: string, kind: "task_complete" | "stage" | "goal_progress" | "details") => ({
  item_id,
  kind,
  created_at: "2026-12-12T10:00:00Z",
});

describe("weekly review (stage 8d)", () => {
  const base = { today: "2026-12-18", weekStart: 0, focus: [] };

  it("progressed: completions, stage moves and goal updates, most first", () => {
    const r = buildReview({
      ...base,
      items: [item("a"), item("b"), item("c")],
      events: [
        ev("a", "task_complete"),
        ev("b", "task_complete"),
        ev("b", "stage"),
        ev("c", "details"),
      ],
    });
    expect(r.progressed.map((p) => [p.id, p.completed, p.stageMoves])).toEqual([
      ["b", 1, 1],
      ["a", 1, 0],
    ]);
    expect(r.from).toBe("2026-12-12");
    expect(r.to).toBe("2026-12-18");
  });

  it("stuck and neglected: only items I work on, stuck is not also neglected", () => {
    const r = buildReview({
      ...base,
      items: [
        item("stuck", { stuck: true }),
        item("quiet"),
        item("touched"),
        item("viewer", { role: "viewer" }),
        item("parked", { parked: true, active: false }),
      ],
      events: [ev("touched", "details")],
    });
    expect(r.stuck.map((i) => i.id)).toEqual(["stuck"]);
    expect(r.neglected.map((i) => i.id)).toEqual(["quiet"]);
  });

  it("goals at risk: overdue or due within 7 days, not reached", () => {
    const r = buildReview({
      ...base,
      items: [
        item("late", { goal: goal("2026-12-10", true) }),
        item("soon", { goal: goal("2026-12-24", false) }),
        item("far", { goal: goal("2027-02-01", false) }),
        item("done", { goal: goal("2026-12-20", false, true) }),
      ],
      events: [],
    });
    expect(r.goalsAtRisk.map((g) => g.id)).toEqual(["late", "soon"]);
  });

  it("focus is for the coming week, keeps order, skips paused or gone items", () => {
    const r = buildReview({
      ...base,
      items: [item("a"), item("b"), item("p", { is_paused: true })],
      events: [],
      focus: [
        { week_of: "2026-12-20", item_id: "b", position: 2 },
        { week_of: "2026-12-20", item_id: "a", position: 1 },
        { week_of: "2026-12-20", item_id: "p", position: 3 },
        { week_of: "2026-12-13", item_id: "b", position: 1 },
      ],
    });
    expect(r.focusWeekOf).toBe("2026-12-20");
    expect(r.focusIds).toEqual(["a", "b"]);
    expect(r.candidates.map((c) => c.id)).toEqual(["a", "b"]);
  });

  it("planning week: the first day of a week plans that week, other days the next", () => {
    expect(planningWeekStart("2026-12-18", 0)).toBe("2026-12-20"); // Friday → Sunday
    expect(planningWeekStart("2026-12-20", 0)).toBe("2026-12-20"); // Sunday → this week
    expect(planningWeekStart("2026-12-18", 1)).toBe("2026-12-21"); // weeks start Monday
  });
});

describe("weekly email", () => {
  it("is Hebrew, right to left, escapes names and links to the review", () => {
    const review = buildReview({
      today: "2026-12-18",
      weekStart: 0,
      focus: [],
      items: [item("a", { name: "<b>חנות</b>" })],
      events: [ev("a", "task_complete")],
    });
    const mail = buildWeeklyEmail("x@example.com", review, "https://tnufa.example");
    expect(mail.subject).toBe("הסיכום השבועי שלך בתנופה");
    expect(mail.html).toContain('dir="rtl"');
    expect(mail.html).toContain("&lt;b&gt;חנות&lt;/b&gt;");
    expect(mail.html).not.toContain("<b>חנות");
    expect(mail.text).toContain("https://tnufa.example/review");
    expect(mail.text).toContain("משימה אחת הושלמה");
  });
});

describe("cron authorization", () => {
  it("needs the exact bearer secret", () => {
    expect(isCronAuthorized("Bearer s3cret", "s3cret")).toBe(true);
    expect(isCronAuthorized("Bearer wrong", "s3cret")).toBe(false);
    expect(isCronAuthorized(null, "s3cret")).toBe(false);
    expect(isCronAuthorized("Bearer ", "")).toBe(false);
    expect(isCronAuthorized("Bearer undefined", undefined)).toBe(false);
  });
});
