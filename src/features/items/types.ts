import type { FormResult } from "@/lib/forms";
import type { GoalStatus } from "./goals";
import type { ParkingStatus } from "./parking";
import type {
  ItemEventRow,
  ItemGoalRow,
  ItemDocumentRow,
  ItemFinanceRow,
  ItemMilestoneRow,
  ItemRow,
  ItemStage,
  ItemType,
  MemberRole,
  ProfileRow,
  ProjectRow,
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
  /** 18: in focus now (and its end date has not passed). */
  inFocus?: boolean;
};

export type ItemFilters = {
  q: string;
  type: ItemType | null;
  stage: ItemStage | null;
  status: "paused" | "active" | null;
  ownership: "shared" | "personal" | null;
  archive: boolean;
  sort: "recent" | "score";
  tag: string | null;
};

export type MemberInfo = {
  userId: string;
  role: MemberRole;
  displayName: string;
  email: string;
  /** Area of responsibility (migration 0045); empty before it runs. */
  responsibility: string;
};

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
  /** Set while the item is parked: when it can be activated, and the active-items limit. */
  parking: ParkingInfo | null;
  /** 18: in focus now (and its end date has not passed). */
  inFocus?: boolean;
  /** 18: the item's projects (the default "כללי" first). */
  projects: ProjectRow[];
  /** Migration 0042: chosen participants of restricted projects (empty before it). */
  projectMembers: { project_id: string; user_id: string }[];
  /** Stage 2: task dependencies (empty before migration 0034). */
  dependencies: { task_id: string; depends_on_id: string }[];
  /** Stage 2 part 2: extra goals and milestones (empty before migration 0035). */
  extraGoals: ItemGoalRow[];
  milestones: ItemMilestoneRow[];
  /** Stage 3 part 2: income and expenses, newest first (empty before migration 0038, and for viewers). */
  finance: ItemFinanceRow[];
  /** Stage 3 part 4: documents the user may see (empty before migration 0039). */
  documents: ItemDocumentRow[];
  /** Migration 0044: the owner's file space, used and total in bytes (null before it). */
  storage: { used: number; limit: number } | null;
};

export type ParkingInfo = {
  status: ParkingStatus;
  /** Active items I work on (owner/editor), for the gentle limit warning. */
  activeCount: number;
  activeLimit: number;
};

/** `upgrade`: the plan limit stopped this (10c): show a link to the pricing page. */
export type ActionResult = (FormResult & { upgrade?: boolean }) | undefined;
