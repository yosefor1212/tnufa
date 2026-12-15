/**
 * "Plan my day" (stage 9c), no AI, simple rules:
 * - tasks with a fixed hour today stay where they are;
 * - inside working hours (from now, if the day has started): urgent first (the morning),
 *   short tasks one after another, long ones after them, "general" at the end;
 * - a task without a duration counts as DEFAULT_DURATION minutes.
 */
import { minutesToTime, timeToMinutes } from "@/lib/dates";
import type { TaskUrgency } from "@/types/database";
import { DEFAULT_DURATION, urgencyRank } from "./index";

export const DEFAULT_WORK_START = "09:00:00";
export const DEFAULT_WORK_END = "18:00:00";
/** Up to this long counts as "short" (they're grouped together). */
export const SHORT_TASK = 30;
/** Planning starts on a round time. */
const STEP = 5;

export type PlanTask = {
  id: string;
  urgency: TaskUrgency | null;
  durationMin: number | null;
  /** "HH:MM" when the task already has an hour today: it stays. */
  fixedAt: string | null;
};

export type PlanSlot = { id: string; start: number; end: number; fixed: boolean };
export type DayPlan = { slots: PlanSlot[]; overflow: string[] };

const duration = (t: PlanTask) => t.durationMin ?? DEFAULT_DURATION;

/** The suggested order of the tasks without an hour. */
export function defaultPlanOrder(tasks: PlanTask[]): string[] {
  const group = (t: PlanTask) =>
    t.urgency === "urgent" ? 0 : t.urgency === "general" ? 3 : duration(t) <= SHORT_TASK ? 1 : 2;
  return tasks
    .map((t, index) => ({ t, index }))
    .filter(({ t }) => !t.fixedAt)
    .sort(
      (a, b) =>
        group(a.t) - group(b.t) ||
        urgencyRank(a.t.urgency) - urgencyRank(b.t.urgency) ||
        duration(a.t) - duration(b.t) ||
        a.index - b.index,
    )
    .map(({ t }) => t.id);
}

/**
 * Lays out the day. `order` = the tasks without an hour, in the order to place them
 * (from defaultPlanOrder, then moved by the user). Minutes since midnight in the result.
 */
export function planDay(
  tasks: PlanTask[],
  order: string[],
  opts: { workStart: string; workEnd: string; nowMinutes: number | null },
): DayPlan {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const busy: PlanSlot[] = tasks
    .filter((t) => t.fixedAt)
    .map((t) => {
      const start = timeToMinutes(t.fixedAt as string);
      return { id: t.id, start, end: start + duration(t), fixed: true };
    });
  const end = timeToMinutes(opts.workEnd);
  const now = opts.nowMinutes === null ? 0 : Math.ceil(opts.nowMinutes / STEP) * STEP;
  let cursor = Math.max(timeToMinutes(opts.workStart), now);

  const placed: PlanSlot[] = [];
  const overflow: string[] = [];
  for (const id of order) {
    const task = byId.get(id);
    if (!task || task.fixedAt) continue;
    const length = duration(task);
    let start = cursor;
    // Skip past every fixed task this one would overlap.
    for (let moved = true; moved;) {
      moved = false;
      for (const b of busy) {
        if (start < b.end && start + length > b.start) {
          start = b.end;
          moved = true;
        }
      }
    }
    if (start + length > end) {
      overflow.push(id);
      continue;
    }
    const slot = { id, start, end: start + length, fixed: false };
    placed.push(slot);
    busy.push(slot);
    cursor = slot.end;
  }
  const slots = [...busy.filter((b) => b.fixed), ...placed].sort((a, b) => a.start - b.start);
  return { slots, overflow };
}

/** "09:00–09:30" */
export function slotLabel(slot: Pick<PlanSlot, "start" | "end">): string {
  return `${minutesToTime(slot.start)}–${minutesToTime(slot.end)}`;
}

/** What "That's my day" sends: each planned task (fixed ones too) with its start time. */
export type PlanSubmission = { id: string; at: string }[];
const TASK_ID = /^[0-9a-f-]{36}$/i;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
/** The most tasks one plan may hold. */
export const MAX_PLAN_TASKS = 60;

/** Reads the plan from the form (JSON). null when anything is off. */
export function parsePlanSubmission(raw: unknown): PlanSubmission | null {
  if (typeof raw !== "string" || raw.length > 10_000) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(value) || !value.length || value.length > MAX_PLAN_TASKS) return null;
  const seen = new Set<string>();
  const out: PlanSubmission = [];
  for (const entry of value) {
    const { id, at } = (entry ?? {}) as { id?: unknown; at?: unknown };
    if (typeof id !== "string" || !TASK_ID.test(id) || seen.has(id)) return null;
    if (typeof at !== "string" || !HHMM.test(at)) return null;
    seen.add(id);
    out.push({ id, at });
  }
  return out;
}

/** Moves one task up (-1) or down (+1) in the order; unchanged at the edges. */
export function moveInOrder(order: string[], id: string, by: -1 | 1): string[] {
  const i = order.indexOf(id);
  const j = i + by;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const next = [...order];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}
