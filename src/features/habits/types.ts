import type { LocalDate } from "@/lib/dates";
import type { HabitStats, MapCell } from "@/lib/planning";

export type Habit = {
  seriesId: string;
  title: string;
  itemId: string;
  itemName: string;
  /** "כל יום", "כל שבוע בימים א, ג" */
  ruleLabel: string;
  /** The open occurrence, to mark it done from here (when it's due today or earlier). */
  openTaskId: string | null;
  canEdit: boolean;
  stats: HabitStats;
  map: MapCell[][];
  /** Days in the map with at least one done occurrence. */
  yearDays: number;
};

export type HabitsData = { today: LocalDate; habits: Habit[] };
