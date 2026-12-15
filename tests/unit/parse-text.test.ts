import { describe, expect, it } from "vitest";
import { hasParsedFields, parseTaskText } from "@/lib/planning";

// 2026-12-15 is a Tuesday.
const today = "2026-12-15";
const items = [
  { id: "nara", name: "NARA" },
  { id: "bakery", name: "מאפייה שכונתית" },
];
const parse = (text: string) => parseTaskText(text, { today, items });

describe("parseTaskText", () => {
  it("reads the example from the spec", () => {
    const p = parse("מחר ב-17:00 לשלוח הצעה ל-NARA דחוף");
    expect(p).toMatchObject({
      title: "לשלוח הצעה ל-NARA",
      scheduled_on: "2026-12-16",
      scheduled_at: "17:00",
      urgency: "urgent",
      itemId: "nara",
    });
  });

  it("leaves plain text alone", () => {
    const p = parse("לקנות חלב");
    expect(p.title).toBe("לקנות חלב");
    expect(hasParsedFields(p)).toBe(false);
  });

  it("reads day words", () => {
    expect(parse("היום להתקשר").scheduled_on).toBe(today);
    expect(parse("מחרתיים להתקשר").scheduled_on).toBe("2026-12-17");
    expect(parse("להתקשר בעוד 3 ימים").scheduled_on).toBe("2026-12-18");
    expect(parse("להתקשר בעוד שבוע").scheduled_on).toBe("2026-12-22");
  });

  it("reads weekdays as the next one after today", () => {
    expect(parse("ביום חמישי לשלוח").scheduled_on).toBe("2026-12-17");
    expect(parse("ביום שלישי לשלוח").scheduled_on).toBe("2026-12-22");
    expect(parse("יום ראשון הבא לשלוח").scheduled_on).toBe("2026-12-20");
  });

  it("reads dates, rolling past ones to next year", () => {
    expect(parse("ב-20.12 לשלוח").scheduled_on).toBe("2026-12-20");
    expect(parse("לשלוח 3/1").scheduled_on).toBe("2027-01-03");
    expect(parse("לשלוח 1.2.2027").scheduled_on).toBe("2027-02-01");
    expect(parse("לשלוח 31.2").scheduled_on).toBeNull();
  });

  it("reads hours", () => {
    expect(parse("פגישה ב־9:30").scheduled_at).toBe("09:30");
    expect(parse("להתקשר בשעה 17").scheduled_at).toBe("17:00");
    expect(parse("להתקשר בשעה 5 בערב").scheduled_at).toBe("17:00");
    expect(parse('להתקשר בשעה 4 אחה"צ').scheduled_at).toBe("16:00");
    expect(parse("להתקשר בשעה 8 בבוקר").scheduled_at).toBe("08:00");
    expect(parse("להתקשר 25:00").scheduled_at).toBeNull();
  });

  it("puts an hour without a day on today", () => {
    expect(parse("להתקשר ב-17:00").scheduled_on).toBe(today);
  });

  it("reads durations", () => {
    expect(parse("לכתוב מסמך 45 דקות").duration_min).toBe(45);
    expect(parse("לכתוב מסמך 45 דק'").duration_min).toBe(45);
    expect(parse("לכתוב מסמך חצי שעה").duration_min).toBe(30);
    expect(parse("לכתוב מסמך שעתיים").duration_min).toBe(120);
    expect(parse("לכתוב מסמך למשך שעה").duration_min).toBe(60);
    expect(parse("לכתוב מסמך 2 שעות").duration_min).toBe(120);
    expect(parse("לכתוב מסמך").duration_min).toBeNull();
  });

  it("reads urgency words", () => {
    expect(parse("דחוף! לשלם חשבון").urgency).toBe("urgent");
    expect(parse("לשלם חשבון בדחיפות").urgency).toBe("urgent");
    expect(parse("לסדר מגירה כללי").urgency).toBe("general");
    expect(parse("לסדר מגירה בינונית").urgency).toBe("medium");
  });

  it("reads the kind", () => {
    const r = parse("תזכורת: לשלם ארנונה מחר");
    expect(r.kind).toBe("reminder");
    expect(r.title).toBe("לשלם ארנונה");
    const m = parse("פגישה עם דנה ביום שני ב-10:00");
    expect(m).toMatchObject({ kind: "meeting", title: "פגישה עם דנה", scheduled_at: "10:00" });
  });

  it("finds item names with a prefix, the longest first", () => {
    expect(parse("להזמין קמח למאפייה שכונתית").itemId).toBe("bakery");
    expect(parse("לשלוח לnara מחר").itemId).toBe("nara");
    expect(parse("לשלוח לנרה").itemId).toBeNull();
  });

  it("does not swallow words that only contain a keyword", () => {
    const p = parse("לבדוק מחירון היומי");
    expect(p.scheduled_on).toBeNull();
    expect(p.title).toBe("לבדוק מחירון היומי");
  });

  it("keeps the whole text when nothing else is left", () => {
    expect(parse("מחר").title).toBe("מחר");
  });

  it("a bare hour after ב, with a hyphen, a maqaf or nothing (17א)", () => {
    for (const [text, at] of [
      ["מחר ב-10 לשלוח הצעה", "10:00"],
      ["מחר ב־10 לשלוח הצעה", "10:00"],
      ["מחר ב10 לשלוח הצעה", "10:00"],
      ["מחר ב-17:30 לשלוח הצעה", "17:30"],
      ["מחר ב־5 בערב לשלוח הצעה", "17:00"],
    ] as const) {
      const r = parse(text);
      expect(r.scheduled_at, text).toBe(at);
      expect(r.scheduled_on, text).toBe("2026-12-16");
      expect(r.title, text).toBe("לשלוח הצעה");
    }
  });

  it("a bare number that isn't an hour stays", () => {
    expect(parse("ב-15.12 לשלוח").scheduled_on).toBe("2026-12-15");
    expect(parse("ב-15.12 לשלוח").scheduled_at).toBeNull();
    expect(parse("לרוץ ב-10 דקות").scheduled_at).toBeNull();
    expect(parse("לחזור ב-3 ימים").scheduled_at).toBeNull();
    expect(parse("פגישה ב-30").scheduled_at).toBeNull();
    expect(parse("ב-24 לסגור").scheduled_at).toBe("00:00");
  });
});
