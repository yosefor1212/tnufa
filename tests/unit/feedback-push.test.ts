import { describe, expect, it } from "vitest";
import { feedbackPush } from "@/features/feedback/message";

describe("feedback phone notification", () => {
  it("names the kind and shortens a long message to one line", () => {
    const p = feedbackPush("bug", "  הכפתור\nלא עובד  ");
    expect(p.title).toBe("משוב חדש בתנופה: תקלה");
    expect(p.body).toBe("הכפתור לא עובד");
    expect(feedbackPush("idea", "א".repeat(300)).body).toHaveLength(120);
    expect(feedbackPush("question", "?").title).toContain("שאלה");
  });
});
