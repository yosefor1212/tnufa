import { describe, expect, it } from "vitest";
import {
  cellToDate,
  classify,
  mapColumns,
  parseCsv,
  parseJson,
  tableToDrafts,
} from "@/features/import/parse";

describe("parseCsv", () => {
  it("reads quotes, escaped quotes, a BOM and semicolons", () => {
    const t = parseCsv('\uFEFFמשימה;תאריך\n"לקנות; חלב";31.12.2026\n"אמר ""שלום""";\n');
    expect(t).toEqual([
      ["משימה", "תאריך"],
      ["לקנות; חלב", "31.12.2026"],
      ['אמר "שלום"', ""],
    ]);
  });
  it("skips blank lines and handles CRLF", () => {
    expect(parseCsv("a,b\r\n\r\n1,2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("parseJson", () => {
  it("takes a list of objects, or the first list inside an object", () => {
    expect(parseJson('[{"title":"a","due":"2026-12-31"}]')).toEqual([
      ["title", "due"],
      ["a", "2026-12-31"],
    ]);
    expect(parseJson('{"tasks":[{"title":"x"}]}')).toEqual([["title"], ["x"]]);
  });
  it("returns null for something else", () => {
    expect(parseJson("not json")).toBeNull();
    expect(parseJson("[1,2]")).toBeNull();
  });
});

describe("cellToDate", () => {
  it("reads the common formats and rejects impossible dates", () => {
    expect(cellToDate("2026-12-31")).toBe("2026-12-31");
    expect(cellToDate("31.12.2026")).toBe("2026-12-31");
    expect(cellToDate("1/2/26")).toBe("2026-02-01");
    expect(cellToDate(new Date(Date.UTC(2026, 11, 31)))).toBe("2026-12-31");
    expect(cellToDate("31.02.2026")).toBeNull();
    expect(cellToDate("מחר")).toBeNull();
  });
});

describe("tableToDrafts", () => {
  it("maps Hebrew and English headers", () => {
    expect(mapColumns(["משימה", "תאריך יעד", "דחיפות", "סטטוס"])).toEqual({
      title: 0,
      due: 1,
      urgency: 2,
      done: 3,
    });
  });
  it("builds drafts with line numbers, urgency, done and date problems", () => {
    const { drafts } = tableToDrafts([
      ["משימה", "תאריך", "דחיפות", "בוצע"],
      ["א", "2026-12-20", "דחוף", "כן"],
      ["ב", "מתישהו", "", ""],
    ]);
    expect(drafts[0]).toMatchObject({
      line: 2,
      title: "א",
      due: "2026-12-20",
      urgency: "urgent",
      done: true,
    });
    expect(drafts[1]).toMatchObject({ line: 3, due: "", problem: "date", done: false });
  });
  it("treats a one-column file as a list of titles, header included", () => {
    const { drafts } = tableToDrafts([["לקנות"], ["להתקשר"]]);
    expect(drafts.map((d) => d.title)).toEqual(["לקנות", "להתקשר"]);
  });
  it("needs a title column otherwise", () => {
    expect(
      tableToDrafts([
        ["a", "b"],
        ["1", "2"],
      ]).hasTitleColumn,
    ).toBe(false);
  });
});

describe("classify", () => {
  const d = (title: string, done = false) => ({
    line: 2,
    title,
    due: "",
    urgency: null,
    done,
    problem: null,
  });
  it("skips duplicates of the item and of the file, history and empty rows", () => {
    const states = classify(
      [d("חלב"), d(" חלב "), d("לחם"), d("לחם"), d("ישן", true), d("")],
      ["חלב"],
      true,
    );
    expect(states).toEqual(["duplicate", "duplicate", "new", "duplicate", "historical", "empty"]);
  });
  it("imports done rows as open work only when asked", () => {
    expect(classify([d("ישן", true)], [], false)).toEqual(["new"]);
  });
});
