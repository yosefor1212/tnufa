/** A project of an item, as the item page shows it (18). */
export type ProjectInfo = {
  id: string;
  name: string;
  /** The "כללי" project every item has: it can't be renamed or archived. */
  isDefault: boolean;
  archived: boolean;
  openCount: number;
  /** Migration 0042: only the owner and the chosen participants see its tasks. */
  restricted: boolean;
  /** Chosen participants (user ids) of a restricted project. */
  memberIds: string[];
};
