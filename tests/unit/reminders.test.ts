import { describe, expect, it } from "vitest";
import { dueReminders, reminderMessage, type ReminderTask } from "@/features/reminders/logic";
import { taskIcs, type IcsTask } from "@/features/export/ics";
import { parsePlanFields, reminderFireAt } from "@/lib/planning";

const TZ = "Asia/Jerusalem"; // UTC+2 in December
const task = (over: Partial<ReminderTask> = {}): ReminderTask => ({
  id: "t1",
  title: "שיחה עם ספק",
  item_id: "i1",
  remind: "before15",
  remind_user_id: "u1",
  scheduled_on: "2026-12-16",
  scheduled_at: "10:00:00",
  ...over,
});

describe("task reminders (stage 9b)", () => {
  it("fire time: at, before, morning", () => {
    expect(reminderFireAt(task({ remind: "at" }), TZ)?.toISOString()).toBe(
      "2026-12-16T08:00:00.000Z",
    );
    expect(reminderFireAt(task(), TZ)?.toISOString()).toBe("2026-12-16T07:45:00.000Z");
    expect(reminderFireAt(task({ remind: "before10" }), TZ)?.toISOString()).toBe(
      "2026-12-16T07:50:00.000Z",
    );
    expect(reminderFireAt(task({ remind: "morning", scheduled_at: null }), TZ)?.toISOString()).toBe(
      "2026-12-16T06:00:00.000Z",
    );
    expect(reminderFireAt(task({ scheduled_at: null }), TZ)).toBeNull();
    expect(reminderFireAt(task({ remind: null }), TZ)).toBeNull();
  });

  it("sends what's due, drops what's hours late, waits for the rest", () => {
    const now = new Date("2026-12-16T07:47:00Z");
    const { send, expired } = dueReminders(
      [
        task({ id: "due" }),
        task({ id: "later", scheduled_at: "11:00:00" }),
        task({ id: "old", scheduled_on: "2026-12-15" }),
        task({ id: "no-tz", remind_user_id: "ghost" }),
      ],
      (id) => (id === "u1" ? TZ : undefined),
      now,
    );
    expect(send.map((t) => t.id)).toEqual(["due"]);
    expect(expired.map((t) => t.id)).toEqual(["old"]);
  });

  it("message text", () => {
    expect(reminderMessage(task(), "מאפייה")).toEqual({
      title: "תזכורת: שיחה עם ספק",
      body: "בעוד 15 דקות (10:00) · מאפייה",
      url: "/today",
      tag: "task-t1",
    });
    expect(reminderMessage(task({ remind: "at" }), "מאפייה").body).toBe("הגיע הזמן · מאפייה");
    expect(reminderMessage(task({ remind: "morning" }), "מאפייה").body).toBe(
      "היום בשעה 10:00 · מאפייה",
    );
  });

  it("the form: a reminder needs a day, and an hour unless it's in the morning", () => {
    const fd = (fields: Record<string, string>) => {
      const f = new FormData();
      for (const [k, v] of Object.entries(fields)) f.set(k, v);
      return f;
    };
    expect(parsePlanFields(fd({ remind: "morning" }))).toHaveProperty("error");
    expect(parsePlanFields(fd({ remind: "at", scheduled_on: "2026-12-16" }))).toHaveProperty(
      "error",
    );
    expect(parsePlanFields(fd({ remind: "morning", scheduled_on: "2026-12-16" }))).toMatchObject({
      fields: { remind: "morning" },
    });
    expect(parsePlanFields(fd({ remind: "" }))).toMatchObject({ fields: { remind: null } });
    // forms without the field leave the reminder alone
    expect("remind" in (parsePlanFields(fd({})) as { fields: object }).fields).toBe(false);
  });
});

describe("calendar file (.ics)", () => {
  const base: IcsTask = {
    id: "t1",
    title: "פגישה, עם; ספק",
    due_on: null,
    scheduled_on: "2026-12-16",
    scheduled_at: "10:00:00",
    duration_min: 60,
    remind: null,
  };
  const opts = {
    itemName: "מאפייה",
    url: "https://example.com/items/i1",
    timeZone: TZ,
    now: new Date("2026-12-15T12:00:00Z"),
  };

  it("a timed event with a 15-minute alert by default", () => {
    const ics = taskIcs(base, opts)!;
    expect(ics).toContain("DTSTART:20261216T080000Z\r\n");
    expect(ics).toContain("DTEND:20261216T090000Z\r\n");
    expect(ics).toContain(String.raw`SUMMARY:פגישה\, עם\; ספק`);
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-PT15M");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("follows the task's reminder; all-day on the due date when there's no plan", () => {
    expect(taskIcs({ ...base, remind: "at" }, opts)).toContain("TRIGGER:PT0M");
    const allDay = taskIcs(
      { ...base, scheduled_on: null, scheduled_at: null, due_on: "2026-12-20" },
      opts,
    )!;
    expect(allDay).toContain("DTSTART;VALUE=DATE:20261220");
    expect(allDay).toContain("DTEND;VALUE=DATE:20261221");
    expect(allDay).toContain("TRIGGER:PT8H");
    expect(taskIcs({ ...base, scheduled_on: null, scheduled_at: null }, opts)).toBeNull();
  });

  it("folds long lines at 75 bytes without splitting a letter", () => {
    const ics = taskIcs({ ...base, title: "א".repeat(100) }, opts)!;
    for (const line of ics.split("\r\n"))
      expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    expect(ics).not.toContain("�");
  });
});
