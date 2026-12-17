import { describe, expect, it } from "vitest";
import { textToDrafts } from "@/features/import/text";

const titles = (text: string) => textToDrafts(text).map((d) => d.title);

describe("tasks from free text", () => {
  it("takes one task per line when there is no list", () => {
    expect(titles("לשלוח הצעה\n\nלהתקשר ללקוח\n")).toEqual(["לשלוח הצעה", "להתקשר ללקוח"]);
  });

  it("reads list markers and ignores the prose around a list", () => {
    const text = [
      "הנה תוכנית לשבוע הראשון שלך, כדי שנוכל להתקדם יחד:",
      "1. לרשום דומיין",
      "2) לפתוח חשבון עסקי",
      "- **לבנות** דף נחיתה:",
      "* [ ] לשלוח הצעה",
      "בהצלחה!",
    ].join("\n");
    expect(titles(text)).toEqual([
      "לרשום דומיין",
      "לפתוח חשבון עסקי",
      "לבנות דף נחיתה",
      "לשלוח הצעה",
    ]);
  });

  it("drops chat labels, headings and dividers of a pasted conversation", () => {
    const text = "You said:\n# תוכנית\n---\nChatGPT said:\n- משימה אחת\n- משימה שתיים";
    expect(titles(text)).toEqual(["משימה אחת", "משימה שתיים"]);
  });

  it("marks checked boxes as history and skips long paragraphs when there is no list", () => {
    const drafts = textToDrafts("- [x] כבר עשיתי\n- [ ] עוד לא");
    expect(drafts.map((d) => d.done)).toEqual([true, false]);
    expect(titles("א ".repeat(100))).toEqual([]);
  });

  it("limits the title and the number of tasks", () => {
    expect(textToDrafts("- " + "א".repeat(500))[0].title).toHaveLength(200);
    expect(
      textToDrafts(Array.from({ length: 700 }, (_, i) => `- משימה ${i}`).join("\n")),
    ).toHaveLength(500);
  });
});
