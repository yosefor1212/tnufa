import type { TaskRow } from "@/types/database";

export type TodayEntry = {
  task: TaskRow;
  itemId: string;
  itemName: string;
  /** Local date (YYYY-MM-DD) the task was first picked. */
  selectedOn: string;
  /** Assignee name, only for shared items. */
  assigneeName: string | null;
};

export type PickerTask = {
  id: string;
  title: string;
  itemId: string;
  itemName: string;
  assigneeId: string | null;
  /** YYYY-MM-DD */
  dueOn: string | null;
};

export type TodayData = {
  today: string;
  timeZone: string;
  open: TodayEntry[];
  done: TodayEntry[];
  picker: PickerTask[];
  /** Open tasks past their due date, mine or unassigned, not on my list yet. */
  overdue: PickerTask[];
  currentUserId: string;
  alerts: {
    /** Number of items "in the works" when above my focus limit (and not dismissed). */
    focusCount: number | null;
    /** Stuck items I work on (owner/editor), minus the ones I hid this week. */
    stuck: { id: string; name: string }[];
    stuckDays: number;
  };
};

/** A dismissed alert comes back after this many days if the situation hasn't changed. */
export const ALERT_SNOOZE_DAYS = 7;
export const FOCUS_ALERT = "focus";
export const stuckAlertKind = (itemId: string) => `stuck:${itemId}`;
