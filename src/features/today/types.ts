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
};

export type TodayData = {
  today: string;
  timeZone: string;
  open: TodayEntry[];
  done: TodayEntry[];
  picker: PickerTask[];
  currentUserId: string;
};
