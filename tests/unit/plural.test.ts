import { describe, expect, it } from "vitest";
import { he } from "@/lib/i18n/he";
import { minutes } from "@/lib/i18n/he-focus";
import {
  activeItemsText,
  daysText,
  durationText,
  fieldsText,
  itemsText,
  minutesText,
  stepsText,
  timesText,
  venturesText,
} from "@/lib/i18n/plural";

/*
 * 17י: correct Hebrew for every count. The helpers are checked directly; then every text
 * function of he.* that takes one number is called with 1, 2, 3, 10 and 11, and must never
 * produce "1 ימים", "2 דקה" and the like.
 */
describe("plural helpers", () => {
  it("days", () => {
    expect([1, 2, 3, 11].map(daysText)).toEqual(["יום אחד", "יומיים", "3 ימים", "11 ימים"]);
  });
  it("minutes", () => {
    expect([1, 2, 25].map(minutesText)).toEqual(["דקה אחת", "2 דקות", "25 דקות"]);
  });
  it("times", () => {
    expect([1, 2, 3].map(timesText)).toEqual(["פעם אחת", "פעמיים", "3 פעמים"]);
  });
  it("things", () => {
    expect(itemsText(1)).toBe("פריט אחד");
    expect(activeItemsText(1)).toBe("פריט פעיל אחד");
    expect(activeItemsText(4)).toBe("4 פריטים פעילים");
    expect(venturesText(1)).toBe("מיזם אחד");
    expect(fieldsText(1)).toBe("שדה אחד");
    expect(stepsText(1)).toBe("צעד אחד");
    expect(stepsText(3)).toBe("3 צעדים");
  });
  it("hours and minutes together (focus)", () => {
    expect([1, 25, 60, 90, 120, 150, 185].map(minutes)).toEqual([
      "דקה אחת",
      "25 דקות",
      "שעה",
      "שעה ו־30 דקות",
      "שעתיים",
      "שעתיים ו־30 דקות",
      "3 שעות ו־5 דקות",
    ]);
  });
});

describe("the focus sentences (17י)", () => {
  it("say 'של ריכוז'", () => {
    expect(he.focus.today(60)).toBe("היום: שעה של ריכוז");
    expect(he.focus.today(30)).toBe("היום: 30 דקות של ריכוז");
    expect(he.focus.saved(30, "אתר")).toBe('נשמרו 30 דקות של ריכוז על "אתר". כל הכבוד!');
    expect(he.focus.startWith(25)).toBe("התחלה · 25 דקות");
  });
  it("late and coming up", () => {
    expect(he.today.late(1)).toBe("באיחור של דקה");
    expect(he.today.late(155)).toBe("באיחור של 2:35 שעות");
    expect(he.today.design.nextUp.in(1)).toBe("בעוד דקה");
    expect(he.today.design.nextUp.in(90)).toBe("בעוד שעה וחצי");
  });
});

/** A noun in the plural right after the digit 1 ("1 ימים"), or in the singular after 2+. */
const WRONG_FOR_ONE =
  /(^|[^\d/:.־-])1 (ימים|דקות|דק'|פעמים|משימות|פריטים|שדות|צעדים|מיזמים|שעות|שאלות|אנשים|שבועות|פריטים)/;
const WRONG_FOR_MANY =
  /(^|[^\d/:.־-])([2-9]|1\d) (יום|דקה|פעם|משימה|פריט|שדה|צעד|מיזם|שעה|שאלה|שבוע)(?![א-ת])/;

describe("every count text", () => {
  const found: { path: string; fn: (n: number) => unknown }[] = [];
  const walk = (o: unknown, path: string) => {
    if (typeof o === "function") {
      if ((o as (...a: unknown[]) => unknown).length === 1) {
        found.push({ path, fn: o as (n: number) => unknown });
      }
    } else if (o && typeof o === "object") {
      for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
    }
  };
  walk(he, "he");

  it("found the text functions", () => {
    expect(found.length).toBeGreaterThan(80);
  });

  it("never say '1 ימים' or '3 יום'", () => {
    const bad: string[] = [];
    for (const { path, fn } of found) {
      for (const n of [1, 2, 3, 10, 11]) {
        let out: unknown;
        try {
          out = fn(n);
        } catch {
          continue; // needs a text, not a number
        }
        if (typeof out !== "string") continue;
        if (n === 1 && WRONG_FOR_ONE.test(out)) bad.push(`${path}(1) = ${out}`);
        if (n > 1 && WRONG_FOR_MANY.test(out)) bad.push(`${path}(${n}) = ${out}`);
      }
    }
    expect(bad, bad.join("\n")).toEqual([]);
  });
});

describe("durationText", () => {
  it("says hours and minutes the way people do", () => {
    expect([1, 45, 60, 90, 120, 135, 150, 180, 210].map(durationText)).toEqual([
      "דקה",
      "45 דק'",
      "שעה",
      "שעה וחצי",
      "שעתיים",
      "שעתיים ו־15 דק'",
      "שעתיים וחצי",
      "3 שעות",
      "3 שעות וחצי",
    ]);
    expect(he.planning.duration.minutes(150)).toBe("שעתיים וחצי");
  });
});
