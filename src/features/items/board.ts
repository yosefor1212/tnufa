import { canDo } from "@/lib/permissions";
import type { ItemStage } from "@/types/database";
import { ITEM_STAGES } from "./filters";
import type { ItemListEntry } from "./types";

export type BoardColumn = { stage: ItemStage; entries: ItemListEntry[] };

/**
 * Items by stage, in stage order (13ב). Parked items stay on the board, with a badge.
 * The personal "כללי" item (17ב) has no stages to move through: not on the board.
 */
export function boardColumns(entries: ItemListEntry[]): BoardColumn[] {
  const onBoard = entries.filter((e) => !e.item.archived_at && !e.item.is_general);
  return ITEM_STAGES.map((stage) => ({
    stage,
    entries: onBoard.filter((e) => e.item.stage === stage),
  }));
}

/** The stages before and after this one: the card's "move" buttons. */
export function neighborStages(stage: ItemStage): {
  prev: ItemStage | null;
  next: ItemStage | null;
} {
  const i = ITEM_STAGES.indexOf(stage);
  return { prev: ITEM_STAGES[i - 1] ?? null, next: ITEM_STAGES[i + 1] ?? null };
}

export const canMoveStage = (e: ItemListEntry) => canDo(e.role, "editContent");
