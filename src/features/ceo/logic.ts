import { isOverdue } from "@/lib/dates";
import { milestoneViews, nextMilestone } from "@/lib/planning";
import { openBlockers, taskStateOf, type DependencyLink } from "@/lib/planning";
import type { ItemMilestoneRow, ItemRow, MilestoneKind, TaskRow } from "@/types/database";

export type CeoItemInput = {
  item: ItemRow;
  isStuck: boolean;
  inFocus: boolean;
  /** 0–100, only when the main goal has a numeric target. */
  goalPercent: number | null;
};

export type CeoTask = Pick<
  TaskRow,
  "id" | "item_id" | "title" | "status" | "due_on" | "completed_at"
> &
  Partial<Pick<TaskRow, "work_state" | "waiting_reason" | "waiting_note">>;

export type CeoRow = {
  item: ItemRow;
  inFocus: boolean;
  isStuck: boolean;
  open: number;
  overdue: number;
  waiting: number;
  blocked: number;
  doneWeek: number;
  goalPercent: number | null;
  milestonesDone: number;
  nextMilestone: MilestoneKind | null;
};

export type CeoDetailTask = { task: CeoTask; itemName: string; note: string | null };

export type CeoData = {
  totals: {
    items: number;
    inFocus: number;
    stuck: number;
    open: number;
    overdue: number;
    waiting: number;
    /** Waiting tasks whose reason is "waiting for a partner". */
    partner: number;
    blocked: number;
    doneWeek: number;
    /** Items waiting in parking (not active yet). */
    parked: number;
  };
  rows: CeoRow[];
  /** The lists behind the numbers (what a click on a number shows). */
  lists: {
    stuck: CeoRow[];
    parked: { item: ItemRow }[];
    overdue: CeoDetailTask[];
    waiting: CeoDetailTask[];
    partner: CeoDetailTask[];
    blocked: CeoDetailTask[];
    open: CeoDetailTask[];
  };
};

/**
 * The CEO screen's numbers (stage 2 part 3). Pure: items and tasks in, counts and the lists behind
 * every count out. Only active items count (not archived, paused or parked); "כללי" is left out.
 * `weekAgo` is an ISO timestamp: tasks completed after it count as done this week.
 */
export function buildCeo(input: {
  items: CeoItemInput[];
  tasks: CeoTask[];
  links: DependencyLink[];
  milestones: ItemMilestoneRow[];
  today: string;
  weekAgo: string;
}): CeoData {
  const { today, weekAgo } = input;
  const active = input.items.filter(
    ({ item }) => !item.is_general && !item.archived_at && !item.is_paused && !item.parked,
  );
  const ids = new Set(active.map((a) => a.item.id));
  const tasks = input.tasks.filter((t) => ids.has(t.item_id));
  const nameOf = new Map(active.map((a) => [a.item.id, a.item.name]));
  const detail = (task: CeoTask): CeoDetailTask => ({
    task,
    itemName: nameOf.get(task.item_id) ?? "",
    note: task.waiting_note ?? null,
  });

  const lists: CeoData["lists"] = {
    stuck: [],
    parked: input.items
      .filter(({ item }) => !item.is_general && !item.archived_at && item.parked)
      .map(({ item }) => ({ item })),
    overdue: [],
    waiting: [],
    partner: [],
    blocked: [],
    open: [],
  };
  const rows: CeoRow[] = active.map((a) => {
    const mine = tasks.filter((t) => t.item_id === a.item.id);
    const open = mine.filter((t) => t.status === "open");
    const overdue = open.filter((t) => isOverdue(t.due_on, today));
    const waiting = open.filter((t) => taskStateOf(t) === "waiting");
    const blocked = open.filter((t) => openBlockers(t.id, input.links, mine).length > 0);
    const doneWeek = mine.filter(
      (t) => t.status === "done" && t.completed_at && t.completed_at >= weekAgo,
    );
    const views = milestoneViews(
      input.milestones.filter((m) => m.item_id === a.item.id),
      today,
    );
    lists.overdue.push(...overdue.map(detail));
    lists.waiting.push(...waiting.map(detail));
    lists.partner.push(...waiting.filter((t) => t.waiting_reason === "partner").map(detail));
    lists.blocked.push(...blocked.map(detail));
    lists.open.push(...open.map(detail));
    return {
      item: a.item,
      inFocus: a.inFocus,
      isStuck: a.isStuck,
      open: open.length,
      overdue: overdue.length,
      waiting: waiting.length,
      blocked: blocked.length,
      doneWeek: doneWeek.length,
      goalPercent: a.goalPercent,
      milestonesDone: views.filter((v) => v.doneOn).length,
      nextMilestone: nextMilestone(views)?.kind ?? null,
    };
  });
  lists.stuck = rows.filter((r) => r.isStuck);
  const sum = (pick: (r: CeoRow) => number) => rows.reduce((n, r) => n + pick(r), 0);
  return {
    totals: {
      items: rows.length,
      inFocus: rows.filter((r) => r.inFocus).length,
      stuck: lists.stuck.length,
      open: sum((r) => r.open),
      overdue: sum((r) => r.overdue),
      waiting: sum((r) => r.waiting),
      partner: lists.partner.length,
      blocked: sum((r) => r.blocked),
      doneWeek: sum((r) => r.doneWeek),
      parked: lists.parked.length,
    },
    rows,
    lists,
  };
}
