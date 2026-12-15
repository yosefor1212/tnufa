import { describe, expect, it } from "vitest";
import {
  clock,
  minutesSpent,
  parseRunning,
  secondsLeft,
  sumByItem,
  validSession,
} from "@/features/focus/logic";
import { minutes } from "@/lib/i18n/he-focus";

const T0 = Date.UTC(2026, 11, 18, 8, 0);
const run = { startedAt: T0, minutes: 25, itemId: "a", itemName: "עסק" };

describe("focus timer", () => {
  it("counts down and stops at zero", () => {
    expect(secondsLeft(run, T0)).toBe(1500);
    expect(clock(secondsLeft(run, T0 + 1000))).toBe("24:59");
    expect(secondsLeft(run, T0 + 26 * 60_000)).toBe(0);
  });

  it("saves the minutes actually spent, at most the planned length", () => {
    expect(minutesSpent(run, T0 + 59_000)).toBe(0);
    expect(minutesSpent(run, T0 + 10.5 * 60_000)).toBe(10);
    expect(minutesSpent(run, T0 + 90 * 60_000)).toBe(25);
  });

  it("reads only a valid saved timer", () => {
    expect(parseRunning(JSON.stringify(run))).toEqual(run);
    expect(parseRunning("{")).toBeNull();
    expect(parseRunning(JSON.stringify({ ...run, minutes: 0 }))).toBeNull();
    expect(parseRunning(JSON.stringify({ startedAt: T0, minutes: 50 }))?.itemId).toBeNull();
  });

  it("the server accepts no more minutes than really passed", () => {
    expect(validSession(T0, 25, T0 + 25 * 60_000)).not.toBeNull();
    expect(validSession(T0, 25, T0 + 5 * 60_000)).toBeNull();
    expect(validSession(T0, 0, T0 + 5 * 60_000)).toBeNull();
    expect(validSession(T0 + 5 * 60_000, 1, T0)).toBeNull();
  });

  it("sums minutes per item, most first", () => {
    expect(
      sumByItem([
        { item_id: "a", minutes: 25 },
        { item_id: null, minutes: 10 },
        { item_id: "b", minutes: 50 },
        { item_id: "a", minutes: 50 },
      ]),
    ).toEqual([
      { id: "a", minutes: 75 },
      { id: "b", minutes: 50 },
      { id: null, minutes: 10 },
    ]);
  });

  it("writes durations in Hebrew", () => {
    expect(minutes(25)).toBe("25 דקות");
    expect(minutes(1)).toBe("דקה אחת");
    expect(minutes(60)).toBe("שעה");
    expect(minutes(130)).toBe("שעתיים ו־10 דקות");
    expect(minutes(185)).toBe("3 שעות ו־5 דקות");
  });
});
