import { formatDate, isLocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";
import { scoreOf35 } from "./scorecard";
import type { ItemEventRow, ItemStage, ItemType, MemberRole } from "@/types/database";

const stageLabel = (v: string | null) => he.items.stages[(v ?? "idea") as ItemStage] ?? v ?? "";
const stageNoun = (v: string | null) => he.items.stageNouns[(v ?? "idea") as ItemStage] ?? v ?? "";
const roleLabel = (v: string | null) => he.members.roles[(v ?? "viewer") as MemberRole] ?? v ?? "";
const dateLabel = (v: string | null) => (v && isLocalDate(v) ? formatDate(v) : null);
const numberLabel = (v: string | null) => (v === null ? "0" : Number(v).toLocaleString("he-IL"));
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
      return h.stage(stageNoun(e.from_value), stageNoun(e.to_value));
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
    case "park":
      return h.park;
    case "unpark":
      return h.unpark;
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
    case "invite":
      return h.invite(e.to_value ?? "", roleLabel(e.from_value));
    case "member_join":
      return h.member_join(e.target_name ?? actorName(e.user_id, ctx), roleLabel(e.to_value));
    case "member_leave":
      return h.member_leave(e.target_name ?? actorName(e.user_id, ctx));
    case "member_remove":
      return h.member_remove(e.target_name ?? he.items.formerMember);
    case "member_role":
      return h.member_role(
        e.target_name ?? he.items.formerMember,
        roleLabel(e.from_value),
        roleLabel(e.to_value),
      );
    case "score":
      // stored as the sum out of 35; shown out of 100 (17ז)
      return h.score(e.to_value === null ? null : String(scoreOf35(Number(e.to_value))));
    case "goal":
      return h.goal(e.to_value);
    case "goal_progress":
      return h.goal_progress(numberLabel(e.from_value), numberLabel(e.to_value));
    case "task_due": {
      const title = (e.task_id && ctx.taskTitles[e.task_id]) || h.unknownTask;
      return h.task_due(title, dateLabel(e.to_value));
    }
    case "task_assign": {
      const title = (e.task_id && ctx.taskTitles[e.task_id]) || h.unknownTask;
      return e.to_value ? h.task_assign(title, actorName(e.to_value, ctx)) : h.task_unassign(title);
    }
  }
}
