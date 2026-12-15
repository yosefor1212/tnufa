import type { CalendarParams } from "@/lib/planning";
import type { TaskKind, TaskUrgency } from "@/types/database";

export type ScheduleTask = {
  id: string;
  title: string;
  itemId: string;
  itemName: string;
  /** null = no day yet (the "unplanned" tray) */
  date: string | null;
  /** "HH:MM" or null (all day) */
  at: string | null;
  durationMin: number | null;
  urgency: TaskUrgency | null;
  kind: TaskKind;
  done: boolean;
  canEdit: boolean;
};

export type ScheduleData = {
  params: CalendarParams;
  today: string;
  days: string[];
  gridStart: number;
  gridEnd: number;
  tasks: ScheduleTask[];
  unplanned: ScheduleTask[];
};
