import type { TaskRow } from "@/types/database";

export type TaskActionResult = { error?: string; success?: string } | undefined;

/** What the item page needs to render its task section. */
export type ItemTasks = {
  itemId: string;
  nextTaskId: string | null;
  tasks: TaskRow[];
  /** Tasks that are in the current user's active "today" list. */
  todayTaskIds: string[];
  /** Display names of item members, by user id. */
  names: Record<string, string>;
  currentUserId: string;
  timeZone: string;
  canEdit: boolean;
  /** Participants who can be assigned. Assignees are shown only when there is more than one. */
  members: { userId: string; name: string }[];
};
