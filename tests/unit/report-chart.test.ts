import { describe, expect, it } from "vitest";
import { reportBars } from "@/features/reports/chart";

const done = (iso: string) => ({ completedAt: iso });
const TZ = "Asia/Jerusalem";

describe("report bars (17ג)", () => {
  it("a week: seven days from the week's start, counted in my time zone", () => {
    // 23:30 UTC on the 14th is already the 15th in Israel
    const bars = reportBars(
      [done("2026-12-14T23:30:00Z"), done("2026-12-15T08:00:00Z"), done("2026-12-13T09:00:00Z")],
      "week",
      "2026-12-15",
      0,
      TZ,
    )!;
    expect(bars).toHaveLength(7);
    expect(bars[0]!.key).toBe("2026-12-13");
    expect(bars.find((b) => b.key === "2026-12-15")!.count).toBe(2);
    expect(bars.find((b) => b.key === "2026-12-13")!.count).toBe(1);
  });

  it("a month has a bar per day; a year a bar per month; a day none", () => {
    expect(reportBars([], "month", "2026-02-10", 0, TZ)).toHaveLength(28);
    const year = reportBars([done("2026-03-02T10:00:00Z")], "year", "2026-06-01", 0, TZ)!;
    expect(year).toHaveLength(12);
    expect(year[2]).toMatchObject({ label: "מרץ", count: 1 });
    expect(reportBars([], "day", "2026-02-10", 0, TZ)).toBeNull();
  });
});
