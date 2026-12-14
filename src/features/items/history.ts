import { he } from "@/lib/i18n/he";
import type { ItemEventRow, ItemStage, ItemType } from "@/types/database";

const stageLabel = (v: string | null) => he.items.stages[(v ?? "idea") as ItemStage] ?? v ?? "";
const typeLabel = (v: string | null) => he.items.types[(v ?? "idea") as ItemType] ?? v ?? "";

export type HistoryContext = {
  /** display name by user id */
  names: Record<string, string>;
  /** current task titles by id */
  taskTitles: Record<string, string>;
  currentUserId: string;
};

export function actorName(userId: string | null, ctx: HistoryContext): string {
  if (!userId) return he.items.formerMember;
  if (userId === ctx.currentUserId) return he.items.you;
  return ctx.names[userId] ?? he.items.formerMember;
}

/** A neutral Hebrew sentence describing what happened (the actor is shown separately). */
export function describeEvent(e: ItemEventRow, ctx: HistoryContext): string {
  const h = he.history;
  const task = e.to_value ?? (e.task_id ? ctx.taskTitles[e.task_id] : undefined) ?? h.unknownTask;
  switch (e.kind) {
    case "create":
      return h.create(typeLabel(e.to_value));
    case "stage":
      return h.stage(stageLabel(e.from_value), stageLabel(e.to_value));
    case "type":
      return h.type(typeLabel(e.from_value), typeLabel(e.to_value));
    case "pause":
      return h.pause(stageLabel(e.from_value));
    case "resume":
      return h.resume(stageLabel(e.to_value));
    case "archive":
      return h.archive;
    case "restore":
      return h.restore;
    case "rename":
      return h.rename(e.from_value ?? "", e.to_value ?? "");
    case "details":
      return h.details;
    case "next_task":
      return h.next_task(task);
    case "task_create":
      return h.task_create(task);
    case "task_complete":
      return h.task_complete(task);
    case "task_reopen":
      return h.task_reopen(task);
    case "task_rename":
      return h.task_rename(e.from_value ?? "", e.to_value ?? "");
    case "task_delete":
      return h.task_delete(task);
    case "task_assign": {
      const title = (e.task_id && ctx.taskTitles[e.task_id]) || h.unknownTask;
      return e.to_value ? h.task_assign(title, actorName(e.to_value, ctx)) : h.task_unassign(title);
    }
  }
}
