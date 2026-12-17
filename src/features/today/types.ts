import type { TaskRow, TaskUrgency } from "@/types/database";

export type TodayEntry = {
  task: TaskRow;
  itemId: string;
  itemName: string;
  /** Local date (YYYY-MM-DD) the task was first picked. */
  selectedOn: string;
  assigneeName: string | null;
  /** Stage 2 part 4: my manual place in the list (migration 0036), null = not placed. */
  position?: number | null;
  /** The item's importance (stage 1): its place in my order, and "in focus now". */
  itemRank?: number | null;
  itemInFocus?: boolean;
};

export type PickerTask = {
  id: string;
  title: string;
  itemId: string;
  itemName: string;
  assigneeId: string | null;
  /** YYYY-MM-DD */
  dueOn: string | null;
  urgency: TaskUrgency | null;
  durationMin: number | null;
};

export type TodayData = {
  today: string;
  timeZone: string;
  /** For the planning fields of the edit dialog. */
  weekStart: number;
  open: TodayEntry[];
  done: TodayEntry[];
  picker: PickerTask[];
  /** Open tasks past their due date, mine or unassigned, not on my list yet. */
  overdue: PickerTask[];
  currentUserId: string;
  /** For the greeting (9e). */
  userName: string;
  /** "בוקר טוב" / "ערב טוב"... by the hour in my time zone. */
  greeting: string;
  /** Minutes since midnight now, in my time zone: "הבא בתור" (17ג). */
  nowMinutes: number;
  /** Days in a row with a task I completed. */
  streak: number;
  alerts: {
    /** Number of items "in the works" when above my focus limit (and not dismissed). */
    focusCount: number | null;
    /** Stuck items I work on (owner/editor), minus the ones I hid this week. */
    stuck: { id: string; name: string }[];
    stuckDays: number;
  };
  tips: TipState;
};

export type TipKind = "overdue" | "too-many-active" | "no-focus" | "goal-no-task" | "stuck";
export const TIP_KINDS: readonly TipKind[] = [
  "overdue",
  "too-many-active",
  "no-focus",
  "goal-no-task",
  "stuck",
];
export const tipAlertKind = (kind: TipKind) => `tip:${kind}`;

/** What the tip card needs to choose one tip (the weekly focus comes from the page). */
export type TipState = {
  overdueCount: number;
  activeCount: number;
  activeLimit: number;
  /** I have items to pick a focus from. */
  hasItems: boolean;
  goalNoTask: { id: string; name: string } | null;
  stuck: { id: string; name: string } | null;
  /** Tip kinds hidden recently. */
  hidden: TipKind[];
};

export type Tip =
  | { kind: "overdue"; count: number }
  | { kind: "too-many-active"; count: number; limit: number }
  | { kind: "no-focus" }
  | { kind: "goal-no-task"; item: { id: string; name: string } }
  | { kind: "stuck"; item: { id: string; name: string } };

/** A dismissed alert comes back after this many days if the situation hasn't changed. */
export const ALERT_SNOOZE_DAYS = 7;
export const FOCUS_ALERT = "focus";
export const stuckAlertKind = (itemId: string) => `stuck:${itemId}`;

/** A task in "plan my day" (stage 9c). */
export type PlanCandidate = {
  id: string;
  title: string;
  itemName: string;
  urgency: TaskUrgency | null;
  durationMin: number | null;
  /** "HH:MM" when it already has an hour today: it stays there. */
  fixedAt: string | null;
};

export type PlanData = {
  today: string;
  /** Today's open tasks. */
  tasks: PlanCandidate[];
  /** Open tasks not on today's list, that can be added. */
  extras: PlanCandidate[];
  /** "HH:MM" */
  workStart: string;
  workEnd: string;
  /** Minutes since midnight now, in my time zone. */
  nowMinutes: number;
};
