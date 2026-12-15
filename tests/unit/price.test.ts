import { describe, expect, it } from "vitest";
import { formatShekels, monthlyOfYearly, yearlySavingPercent } from "@/lib/billing/price";

describe("prices (10d)", () => {
  it("formats agorot as shekels", () => {
    expect(formatShekels(1490)).toBe("14.90");
    expect(formatShekels(11900)).toBe("119");
    expect(formatShekels(2490)).toBe("24.90");
    expect(formatShekels(0)).toBe("0");
  });
  it("spreads the yearly price and shows the saving", () => {
    expect(formatShekels(monthlyOfYearly(11900))).toBe("9.91");
    expect(yearlySavingPercent(1490, 11900)).toBe(33);
    expect(yearlySavingPercent(2490, 19900)).toBe(33);
    expect(yearlySavingPercent(0, 0)).toBe(0);
    expect(yearlySavingPercent(1000, 12000)).toBe(0);
  });
});
