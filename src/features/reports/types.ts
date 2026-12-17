import type { LocalDate, Period } from "@/lib/dates";
import type { ItemEventRow } from "@/types/database";
import type { PeriodComparison } from "./compare";

export type ReportMode = "mine" | "item";

export type ReportParams = {
  mode: ReportMode;
  period: Period;
  /** Any day inside the period shown. */
  date: LocalDate;
  /** Item filter (optional in "mine", required in "item"). */
  itemId: string | null;
  /** Stage 3: the personal report of one participant (item mode only). */
  memberId: string | null;
};

export type CompletedTask = {
  id: string;
  title: string;
  itemId: string;
  completedAt: string;
  completedBy: string | null;
  /** Completed after its due date. */
  late: boolean;
  /** The task's estimated duration in minutes, when it has one. */
  plannedMin?: number;
};

/** An open task past its due date (current state, not tied to the period). */
export type OverdueTask = { id: string; title: string; itemId: string; dueOn: string };

export type ReportItem = { id: string; name: string; archived: boolean };

export type CountLine = {
  id: string;
  label: string;
  count: number;
  /** Total estimated minutes of the completed tasks (only when some had an estimate). */
  plannedMin?: number;
};

export type ReportData = {
  params: ReportParams;
  today: LocalDate;
  timeZone: string;
  weekStart: number;
  currentUserId: string;
  items: ReportItem[];
  /** "item" mode without a (valid) item chosen. */
  needsItem: boolean;
  isCurrentPeriod: boolean;
  tasks: CompletedTask[];
  byItem: CountLine[];
  /** Only for a shared item in "item" mode. */
  byMember: CountLine[] | null;
  events: ItemEventRow[];
  names: Record<string, string>;
  overdue: OverdueTask[];
  /** My focus-timer minutes in the period (14א). Null before migration 0029. */
  focus: FocusSummary | null;
  /** Stage 2 part 5: this period against the one before it. */
  comparison: PeriodComparison | null;
  /** Stage 3: set while the report is one participant's personal report. */
  focusedMember: { id: string; label: string } | null;
};

export type FocusSummary = { total: number; byItem: { id: string | null; minutes: number }[] };
