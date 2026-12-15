import { describe, expect, it } from "vitest";
import { feedQuery, inFeed, parseFeedFilters, rruleOf } from "@/features/calendar/filters";
import { NO_FILTERS } from "@/features/calendar/filters";
import { calendarIcs, taskEventLines } from "@/features/export/ics";

const ITEM = "11111111-1111-4111-8111-111111111111";
const task = {
  item_id: ITEM,
  urgency: "urgent" as const,
  scheduled_on: "2026-12-16",
  scheduled_at: "09:30:00",
  due_on: null,
  status: "open" as const,
  kind: "meeting" as const,
};

describe("calendar feed (11c)", () => {
  it("filters round-trip through the link", () => {
    const f = {
      kinds: ["meeting" as const],
      urgency: ["urgent" as const, "medium" as const],
      timedOnly: true,
      items: [ITEM],
      scope: "shared" as const,
    };
    const q = feedQuery(f);
    expect(q).toBe(`?kind=meeting&urgency=urgent,medium&timed=1&items=${ITEM}&scope=shared`);
    expect(parseFeedFilters(new URLSearchParams(q.slice(1)))).toEqual(f);
    expect(feedQuery(NO_FILTERS)).toBe("");
    expect(parseFeedFilters(new URLSearchParams("kind=party&scope=x&items=bad"))).toEqual(
      NO_FILTERS,
    );
  });

  it("keeps only open tasks with a day that pass the filters", () => {
    const shared = new Set<string>();
    expect(inFeed(task, NO_FILTERS, shared)).toBe(true);
    expect(inFeed({ ...task, status: "done" }, NO_FILTERS, shared)).toBe(false);
    expect(inFeed({ ...task, scheduled_on: null, due_on: null }, NO_FILTERS, shared)).toBe(false);
    expect(
      inFeed({ ...task, scheduled_at: null }, { ...NO_FILTERS, timedOnly: true }, shared),
    ).toBe(false);
    expect(inFeed(task, { ...NO_FILTERS, kinds: ["task"] }, shared)).toBe(false);
    expect(inFeed({ ...task, kind: undefined }, { ...NO_FILTERS, kinds: ["task"] }, shared)).toBe(
      true,
    );
    expect(inFeed(task, { ...NO_FILTERS, urgency: ["general"] }, shared)).toBe(false);
    expect(inFeed(task, { ...NO_FILTERS, scope: "shared" }, shared)).toBe(false);
    expect(inFeed(task, { ...NO_FILTERS, scope: "shared" }, new Set([ITEM]))).toBe(true);
    expect(inFeed(task, { ...NO_FILTERS, scope: "personal" }, new Set([ITEM]))).toBe(false);
  });

  it("turns repeat rules into the calendar's own", () => {
    const rule = (over: object) => ({
      freq: "weekly",
      interval: 2,
      weekdays: [0, 2],
      anchor: "2026-12-15",
      template: { title: "x" },
      ...over,
    });
    expect(rruleOf(rule({}))).toBe("FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,TU");
    expect(rruleOf(rule({ freq: "daily", interval: 1 }))).toBe("FREQ=DAILY");
    expect(rruleOf(rule({ freq: "monthly", interval: 1, monthDay: 15 }))).toBe(
      "FREQ=MONTHLY;BYMONTHDAY=15",
    );
    expect(rruleOf(rule({ freq: "monthly", monthDay: 31 }))).toBeNull();
    expect(rruleOf(rule({ freq: "daily", times: ["08:00", "20:00"] }))).toBeNull();
    expect(rruleOf(null)).toBeNull();
  });

  it("builds a named calendar that refreshes", () => {
    const event = taskEventLines(
      {
        id: "t1",
        title: "שיחה; עם לקוח",
        due_on: null,
        scheduled_on: "2026-12-16",
        scheduled_at: "09:30",
        duration_min: 30,
        remind: null,
      },
      {
        itemName: "מיזם",
        url: "https://x.test/items/1",
        timeZone: "Asia/Jerusalem",
        now: new Date("2026-12-15T10:00:00Z"),
        alarm: false,
        rrule: "FREQ=DAILY",
      },
    )!;
    const ics = calendarIcs([event], "תנופה");
    expect(ics).toContain("X-WR-CALNAME:תנופה");
    expect(ics).toContain("DTSTART:20261216T073000Z");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain(String.raw`SUMMARY:שיחה\; עם לקוח`);
    expect(ics).not.toContain("VALARM");
  });
});
