import { describe, expect, it } from "vitest";
import { parseRecurrence, type Recurrence } from "@/lib/planning/recurrence";
import { parseRecurrenceFields } from "@/lib/planning/recurrence-form";
import { seriesAllows, seriesStats } from "@/lib/planning/series";

const rule = (over: Partial<Recurrence> = {}): Recurrence => ({
  freq: "daily",
  interval: 1,
  weekdays: [],
  monthDay: null,
  times: [],
  anchor: "2026-12-15",
  template: { title: "t", urgency: null, duration_min: null, remind: null },
  ...over,
});

describe("seriesAllows", () => {
  it("allows any day by default", () => expect(seriesAllows(rule(), "2030-01-01")).toBe(true));
  it("blocks everything while paused", () =>
    expect(seriesAllows(rule({ paused: true }), "2026-12-16")).toBe(false));
  it("allows the end day itself, not the day after", () => {
    const r = rule({ until: "2026-12-20" });
    expect(seriesAllows(r, "2026-12-20")).toBe(true);
    expect(seriesAllows(r, "2026-12-21")).toBe(false);
  });
});

describe("seriesStats", () => {
  const today = "2026-12-16";
  it("counts done, not done (open and past) and postponed", () => {
    const s = seriesStats(
      [
        { status: "done", scheduled_on: "2026-12-13" },
        { status: "done", scheduled_on: "2026-12-14", postponed_count: 1 },
        { status: "open", scheduled_on: "2026-12-15" },
        { status: "open", scheduled_on: "2026-12-16" },
        { status: "open", scheduled_on: "2026-12-17", postponed_count: 2 },
      ],
      today,
    );
    expect(s).toEqual({ done: 2, notDone: 1, postponed: 2, percent: 67 });
  });
  it("has no percent before anything is due", () => {
    expect(seriesStats([{ status: "open", scheduled_on: today }], today).percent).toBeNull();
  });
});

describe("rule fields", () => {
  it("keeps paused, until and each when parsing a stored rule", () => {
    const parsed = parseRecurrence(rule({ paused: true, until: "2027-01-01", each: true }));
    expect(parsed).toMatchObject({ paused: true, until: "2027-01-01", each: true });
  });
  it("drops a malformed end date", () => {
    expect(parseRecurrence({ ...rule(), until: "soon" })?.until).toBeUndefined();
  });
  it("reads the form and refuses an end before the start", () => {
    const tpl = { title: "t", urgency: null, duration_min: null, remind: null };
    const ok = new FormData();
    ok.set("repeat", "daily");
    ok.set("repeat_until", "2026-12-31");
    ok.set("repeat_each", "1");
    expect(parseRecurrenceFields(ok, "x", "2026-12-16", tpl)).toMatchObject({
      rule: { until: "2026-12-31", each: true },
    });
    const bad = new FormData();
    bad.set("repeat", "daily");
    bad.set("repeat_until", "2026-12-01");
    expect(parseRecurrenceFields(bad, "x", "2026-12-16", tpl)).toHaveProperty("error");
  });
});
