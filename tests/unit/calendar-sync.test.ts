import { afterEach, describe, expect, it, vi } from "vitest";
import {
  calendarSyncEnabled,
  decryptToken,
  encryptToken,
  googleEventToTaskPatch,
  taskToGoogleEvent,
} from "@/lib/calendar-sync";

afterEach(() => vi.unstubAllEnvs());
const TZ = "Asia/Jerusalem";
const task = {
  id: "t1",
  title: "שיחה",
  scheduled_on: "2026-12-16",
  scheduled_at: "09:30:00",
  duration_min: 45,
  due_on: null,
};

describe("Google Calendar sync, infrastructure (11d)", () => {
  it("is off unless switched on with all its secrets", () => {
    expect(calendarSyncEnabled()).toBe(false);
    vi.stubEnv("GOOGLE_CALENDAR_SYNC_ENABLED", "true");
    expect(calendarSyncEnabled()).toBe(false);
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "id");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "s");
    vi.stubEnv("CALENDAR_TOKEN_KEY", "k");
    expect(calendarSyncEnabled()).toBe(true);
  });

  it("a task becomes an event and back, in the user's time zone", () => {
    const event = taskToGoogleEvent(task, TZ, "https://x.test/items/1")!;
    expect(event.start).toEqual({ dateTime: "2026-12-16T07:30:00.000Z", timeZone: TZ });
    expect(event.end?.dateTime).toBe("2026-12-16T08:15:00.000Z");
    expect(event.extendedProperties?.private?.tnufaTaskId).toBe("t1");
    expect(googleEventToTaskPatch(event, TZ)).toEqual({
      title: "שיחה",
      scheduled_on: "2026-12-16",
      scheduled_at: "09:30",
      duration_min: 45,
    });
  });

  it("all-day, no day, and an event cancelled in Google", () => {
    const allDay = taskToGoogleEvent({ ...task, scheduled_at: null }, TZ, "")!;
    expect(allDay.start).toEqual({ date: "2026-12-16" });
    expect(allDay.end).toEqual({ date: "2026-12-17" });
    expect(taskToGoogleEvent({ ...task, scheduled_on: null }, TZ, "")).toBeNull();
    expect(googleEventToTaskPatch({ start: { date: "2026-12-20" } }, TZ)).toEqual({
      scheduled_on: "2026-12-20",
      scheduled_at: null,
    });
    expect(googleEventToTaskPatch({ status: "cancelled" }, TZ)).toEqual({
      scheduled_on: null,
      scheduled_at: null,
    });
  });

  it("refresh tokens are sealed with the app key", () => {
    const sealed = encryptToken("refresh-123", "key-a");
    expect(sealed).not.toContain("refresh-123");
    expect(decryptToken(sealed, "key-a")).toBe("refresh-123");
    expect(decryptToken(sealed, "key-b")).toBeNull();
    expect(decryptToken("garbage", "key-a")).toBeNull();
  });
});
