import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";

describe("CSV for Excel", () => {
  it("starts with a BOM and uses CRLF", () => {
    const csv = toCsv(["שם", "שלב"], [["בול בקטע", "בהקמה"]]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toBe("﻿שם,שלב\r\nבול בקטע,בהקמה\r\n");
  });

  it("quotes commas, quotes and new lines", () => {
    expect(toCsv(["a"], [['אמר "שלום", ויצא\nשורה']])).toContain('"אמר ""שלום"", ויצא\nשורה"');
  });

  it("neutralises formulas", () => {
    expect(toCsv(["a"], [["=HYPERLINK(1)"], ["-5"], [-5]])).toBe(
      "﻿a\r\n'=HYPERLINK(1)\r\n'-5\r\n-5\r\n",
    );
  });

  it("empty values stay empty", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe("﻿a,b\r\n,\r\n");
  });
});
