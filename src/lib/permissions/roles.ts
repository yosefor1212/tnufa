import type { MemberRole } from "@/types/database";

/**
 * What each role may do on a shared item (spec section 5).
 * UI uses this to hide controls; the database (RLS + triggers) enforces the same rules.
 */
export type ItemAction =
  | "view"
  | "editContent" // tasks, notes, stage, type, pause
  | "manageMembers"
  | "archive"
  | "delete";

const MATRIX: Record<MemberRole, readonly ItemAction[]> = {
  owner: ["view", "editContent", "manageMembers", "archive", "delete"],
  editor: ["view", "editContent"],
  viewer: ["view"],
};

export function canDo(role: MemberRole | null | undefined, action: ItemAction): boolean {
  return role ? MATRIX[role].includes(action) : false;
}
