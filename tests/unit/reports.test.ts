import { describe, expect, it } from "vitest";
import { countByItem, countByMember } from "@/features/reports/logic";
import { parseReportParams, reportHref } from "@/features/reports/params";
import type { CompletedTask } from "@/features/reports/types";

const ID = "11111111-2222-3333-4444-555555555555";

describe("report URL params", () => {
  it("defaults to my report, this week, today", () => {
    expect(parseReportParams({}, "2026-12-14")).toEqual({
      mode: "mine",
      period: "week",
      date: "2026-12-14",
      itemId: null,
      memberId: null,
    });
  });

  it("reads valid values and ignores invalid ones", () => {
    expect(
      parseReportParams(
        { mode: "item", period: "year", date: "2025-03-01", item: ID },
        "2026-12-14",
      ),
    ).toEqual({ mode: "item", period: "year", date: "2025-03-01", itemId: ID, memberId: null });
    expect(
      parseReportParams(
        { mode: "x", period: "decade", date: "2026-02-31", item: "1 or 1=1" },
        "2026-12-14",
      ),
    ).toEqual({ mode: "mine", period: "week", date: "2026-12-14", itemId: null, memberId: null });
  });

  it("builds short links that round-trip", () => {
    const p = parseReportParams({}, "2026-12-14");
    expect(reportHref(p)).toBe("/reports?date=2026-12-14");
    const href = reportHref(p, { mode: "item", period: "month", itemId: ID, memberId: null });
    const back = parseReportParams(
      Object.fromEntries(new URL(href, "http://x").searchParams),
      "2026-12-14",
    );
    expect(back).toEqual({
      mode: "item",
      period: "month",
      date: "2026-12-14",
      itemId: ID,
      memberId: null,
    });
  });
});

describe("report counts", () => {
  const t = (id: string, itemId: string, by: string | null): CompletedTask => ({
    id,
    title: id,
    itemId,
    completedAt: "2026-12-14T10:00:00Z",
    completedBy: by,
    late: false,
  });
  const tasks = [t("1", "a", "u1"), t("2", "b", "u2"), t("3", "b", "u1"), t("4", "b", null)];

  it("counts per item, busiest first", () => {
    const items = [
      { id: "a", name: "אלף", archived: false },
      { id: "b", name: "בול בקטע", archived: true },
    ];
    expect(countByItem(tasks, items)).toEqual([
      { id: "b", label: "בול בקטע", count: 3 },
      { id: "a", label: "אלף", count: 1 },
    ]);
  });

  it("counts per member, with former members grouped", () => {
    const names: Record<string, string> = { u1: "את/ה", u2: "דנה" };
    const lines = countByMember(tasks, (id) => (id ? names[id] : "משתתף לשעבר"));
    expect(lines[0]).toEqual({ id: "u1", label: "את/ה", count: 2 });
    expect(lines).toContainEqual({ id: "", label: "משתתף לשעבר", count: 1 });
  });
});

describe("personal report of a participant (stage 3)", () => {
  const MEMBER = "11111111-2222-3333-4444-555555555555";

  it("reads the member only in item mode with an item", () => {
    const parse = (search: Record<string, string>) => parseReportParams(search, "2026-12-14");
    expect(parse({ mode: "item", item: ID, member: MEMBER }).memberId).toBe(MEMBER);
    expect(parse({ mode: "mine", item: ID, member: MEMBER }).memberId).toBeNull();
    expect(parse({ mode: "item", member: MEMBER }).memberId).toBeNull();
    expect(parse({ mode: "item", item: ID, member: "x' or 1=1" }).memberId).toBeNull();
  });

  it("keeps the member in the link", () => {
    const params = parseReportParams({ mode: "item", item: ID, member: MEMBER }, "2026-12-14");
    expect(reportHref(params)).toContain(`member=${MEMBER}`);
    expect(reportHref(params, { memberId: null })).not.toContain("member=");
  });
});
