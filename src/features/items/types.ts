import type { GoalStatus } from "./goals";
import type {
  ItemEventRow,
  ItemRow,
  ItemStage,
  ItemType,
  MemberRole,
  ProfileRow,
  TaskRow,
} from "@/types/database";

/** One row in the main list. */
export type ItemListEntry = {
  item: ItemRow;
  role: MemberRole;
  isShared: boolean;
  doneCount: number;
  totalCount: number;
  nextTaskTitle: string | null;
  isStuck: boolean;
  /** The user's "stuck" threshold in days. */
  stuckDays: number;
  goal: GoalStatus | null;
};

export type ItemFilters = {
  q: string;
  type: ItemType | null;
  stage: ItemStage | null;
  status: "paused" | "active" | null;
  ownership: "shared" | "personal" | null;
  archive: boolean;
  sort: "recent" | "score";
};

export type MemberInfo = { userId: string; role: MemberRole; displayName: string; email: string };

export type ItemDetail = {
  item: ItemRow;
  role: MemberRole;
  currentUserId: string;
  members: MemberInfo[];
  events: ItemEventRow[];
  /** Current titles of the item's tasks, by id (for history lines). */
  taskTitles: Record<string, string>;
  tasks: TaskRow[];
  /** Task ids in the current user's active "today" list. */
  todayTaskIds: string[];
  doneCount: number;
  totalCount: number;
  isStuck: boolean;
  profile: ProfileRow;
};

export type ActionResult = { error?: string; success?: string } | undefined;
