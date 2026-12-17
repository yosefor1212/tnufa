import type { FormResult } from "@/lib/forms";
import type { ProjectInfo } from "@/features/projects";
import type { TaskRow } from "@/types/database";

export type TaskActionResult = FormResult | undefined;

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
  /** Today in my time zone (YYYY-MM-DD) and my first day of the week, for the "when" choices. */
  today: string;
  weekStart: number;
  canEdit: boolean;
  /** The item's owner: the only one who can restrict a project to chosen participants. */
  isOwner?: boolean;
  /** ?assignee= : "me", "none" or a participant id (shared items only). */
  assigneeFilter?: string | null;
  /** Participants who can be assigned. Assignees are shown only when there is more than one. */
  members: { userId: string; name: string }[];
  /** 18: the item's projects ("כללי" first, always there). */
  projects: ProjectInfo[];
  /** Stage 2: "task waits for depends_on" links of this item (empty before migration 0034). */
  dependencies?: { task_id: string; depends_on_id: string }[];
};
