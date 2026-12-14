import type {
  ItemEventRow,
  ItemRow,
  ItemStage,
  ItemType,
  MemberRole,
  ProfileRow,
} from "@/types/database";

/** One row in the main list. */
export type ItemListEntry = {
  item: ItemRow;
  role: MemberRole;
  isShared: boolean;
  doneCount: number;
  totalCount: number;
  nextTaskTitle: string | null;
};

export type ItemFilters = {
  q: string;
  type: ItemType | null;
  stage: ItemStage | null;
  status: "paused" | "active" | null;
  ownership: "shared" | "personal" | null;
  archive: boolean;
};

export type MemberInfo = { userId: string; role: MemberRole; displayName: string };

export type ItemDetail = {
  item: ItemRow;
  role: MemberRole;
  currentUserId: string;
  members: MemberInfo[];
  events: ItemEventRow[];
  /** Current titles of the item's tasks, by id (for history lines). */
  taskTitles: Record<string, string>;
  nextTaskTitle: string | null;
  doneCount: number;
  totalCount: number;
  profile: ProfileRow;
};

export type ActionResult = { error?: string; success?: string } | undefined;
