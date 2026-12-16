/** 14א: the focus timer's rules. Pure, no browser or database. */

/** 17ז: quick choices; any other length from 5 to 180 ("זמן אחר"). The database allows 1..180. */
export const FOCUS_LENGTHS = [10, 15, 25, 45, 60, 90] as const;
export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 180;
export const BREAK_MINUTES = 5;
export const EXTEND_MINUTES = 5;
export const DEFAULT_FOCUS_MINUTES = 25;
export const STORAGE_KEY = "tnufa-focus";
/** The last length chosen on this device. */
export const LAST_KEY = "tnufa-focus-last";

/** A running timer, kept on the device so it survives navigation and reloads. */
export type RunningFocus = {
  startedAt: number;
  minutes: number;
  itemId: string | null;
  itemName: string | null;
  /** 17ז: a break is timed the same way but never saved. */
  kind: "focus" | "break";
};

export function parseRunning(raw: string | null): RunningFocus | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<RunningFocus>;
    if (typeof v.startedAt !== "number" || !Number.isFinite(v.startedAt)) return null;
    if (typeof v.minutes !== "number" || v.minutes < 1 || v.minutes > MAX_FOCUS_MINUTES)
      return null;
    return {
      startedAt: v.startedAt,
      minutes: Math.round(v.minutes),
      itemId: typeof v.itemId === "string" ? v.itemId : null,
      itemName: typeof v.itemName === "string" ? v.itemName : null,
      kind: v.kind === "break" ? "break" : "focus",
    };
  } catch {
    return null;
  }
}

/** Seconds left (never below 0). */
export function secondsLeft(r: RunningFocus, now: number): number {
  return Math.max(0, Math.ceil((r.startedAt + r.minutes * 60_000 - now) / 1000));
}

/** Whole minutes to save: the planned length when done, else the minutes actually spent. */
export function minutesSpent(r: RunningFocus, now: number): number {
  const spent = Math.floor((now - r.startedAt) / 60_000);
  return Math.max(0, Math.min(r.minutes, spent));
}

/** "24:59" */
export function clock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export type FocusLine = { id: string | null; minutes: number };

/** Minutes per item, most first. Sessions without an item (or a deleted one) share one line. */
export function sumByItem(rows: { item_id: string | null; minutes: number }[]): FocusLine[] {
  const by = new Map<string | null, number>();
  for (const r of rows) by.set(r.item_id, (by.get(r.item_id) ?? 0) + r.minutes);
  return [...by.entries()]
    .map(([id, minutes]) => ({ id, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
}

/** What the server accepts: 1..planned, and no more than the real time since the start. */
export function validSession(
  startedAt: number,
  minutes: number,
  now: number,
): { startedAt: Date; minutes: number } | null {
  if (!Number.isFinite(startedAt) || !Number.isInteger(minutes)) return null;
  if (minutes < 1 || minutes > MAX_FOCUS_MINUTES) return null;
  if (startedAt > now + 60_000 || startedAt < now - 24 * 3_600_000) return null;
  if (minutes > Math.ceil((now - startedAt) / 60_000) + 1) return null;
  return { startedAt: new Date(startedAt), minutes };
}

/** A length typed in "זמן אחר", or the saved last choice: whole minutes, 5..180, else null. */
export function validLength(value: unknown): number | null {
  const n = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof n !== "number" || !Number.isFinite(n)) return null;
  const m = Math.round(n);
  return m >= MIN_FOCUS_MINUTES && m <= MAX_FOCUS_MINUTES ? m : null;
}

/** "+5 דקות" inside a running session, never past the maximum. */
export function extendFocus(r: RunningFocus): RunningFocus {
  return { ...r, minutes: Math.min(MAX_FOCUS_MINUTES, r.minutes + EXTEND_MINUTES) };
}

export function canExtend(r: RunningFocus): boolean {
  return r.kind === "focus" && r.minutes + EXTEND_MINUTES <= MAX_FOCUS_MINUTES;
}
