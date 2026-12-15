import { isOverdue, type LocalDate } from "@/lib/dates";
import type { ItemRow } from "@/types/database";

export type GoalFields = Pick<
  ItemRow,
  "goal_text" | "goal_target" | "goal_current" | "goal_unit" | "goal_due_on"
> &
  Partial<Pick<ItemRow, "goal_note">>;

export type GoalStatus = {
  text: string;
  /** 0–100, only with a numeric target. */
  percent: number | null;
  current: number;
  target: number | null;
  unit: string;
  dueOn: string | null;
  /** Free note on where things stand. */
  note: string | null;
  reached: boolean;
  /** The due date passed and the goal wasn't reached. */
  overdue: boolean;
};

/** The goal of an item, or null when it has none. */
export function goalStatus(item: GoalFields, today: LocalDate): GoalStatus | null {
  if (!item.goal_text) return null;
  const target = item.goal_target ?? null;
  const current = item.goal_current ?? 0;
  const percent = target ? Math.min(100, Math.round((current / target) * 100)) : null;
  const reached = target !== null && current >= target;
  return {
    text: item.goal_text,
    percent,
    current,
    target,
    unit: item.goal_unit ?? "",
    dueOn: item.goal_due_on,
    note: item.goal_note ?? null,
    reached,
    overdue: !reached && isOverdue(item.goal_due_on, today),
  };
}

export function formatGoalNumber(n: number): string {
  return n.toLocaleString("he-IL", { maximumFractionDigits: 2 });
}
