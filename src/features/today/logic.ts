import { isOverdue, toLocalDate } from "@/lib/dates";
import { urgencyRank } from "@/lib/planning";
import type { TaskRow } from "@/types/database";
import type { PickerTask, Tip, TipState, TodayEntry } from "./types";

export type SelectionLite = { task_id: string; selected_on: string; position?: number | null };
export type ItemLite = {
  id: string;
  name: string;
  archived_at: string | null;
  shared: boolean;
  /** I may add this item's tasks to my today list (editor or owner). */
  canPick: boolean;
  /** Stage 1 importance: place in my manual order, and "in focus now". */
  rank?: number | null;
  inFocus?: boolean;
};

/**
 * Builds the "today" list from my active selections.
 * - Open tasks stay (carry over) until completed or removed, whatever day they were picked.
 * - Completed tasks show only if they were completed today (in my time zone).
 * - Tasks of archived items are hidden.
 */
export function buildTodayList(
  selections: SelectionLite[],
  tasks: TaskRow[],
  items: ItemLite[],
  names: Record<string, string>,
  today: string,
  timeZone: string,
): { open: TodayEntry[]; done: TodayEntry[] } {
  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const itemById = new Map(items.map((i) => [i.id, i]));
  const open: TodayEntry[] = [];
  const done: TodayEntry[] = [];

  for (const s of selections) {
    const task = taskById.get(s.task_id);
    const item = task ? itemById.get(task.item_id) : undefined;
    if (!task || !item || item.archived_at) continue;
    const entry: TodayEntry = {
      task,
      itemId: item.id,
      itemName: item.name,
      selectedOn: s.selected_on,
      assigneeName: item.shared && task.assignee_id ? (names[task.assignee_id] ?? null) : null,
      position: s.position ?? null,
      itemRank: item.rank ?? null,
      itemInFocus: item.inFocus ?? false,
    };
    if (task.status === "open") open.push(entry);
    else if (task.completed_at && toLocalDate(task.completed_at, timeZone) === today)
      done.push(entry);
  }

  open.sort(compareOpenEntries);
  done.sort((a, b) => (a.task.completed_at ?? "").localeCompare(b.task.completed_at ?? ""));
  return { open, done };
}

/**
 * My manual order first (stage 2 part 4). Then urgency (the task's own), then the hour planned
 * (no hour after), then how important the item is to me (in focus, then my order), then the oldest pick.
 */
export function compareOpenEntries(a: TodayEntry, b: TodayEntry): number {
  const pa = a.position ?? Number.POSITIVE_INFINITY;
  const pb = b.position ?? Number.POSITIVE_INFINITY;
  if (pa !== pb) return pa < pb ? -1 : 1;
  return (
    urgencyRank(a.task.urgency) - urgencyRank(b.task.urgency) ||
    (a.task.scheduled_at ?? "99").localeCompare(b.task.scheduled_at ?? "99") ||
    itemImportance(a) - itemImportance(b) ||
    a.selectedOn.localeCompare(b.selectedOn) ||
    a.task.created_at.localeCompare(b.task.created_at)
  );
}

/** 0 = in focus now, then my manual order of items, then items I never ranked. */
function itemImportance(e: TodayEntry): number {
  if (e.itemInFocus) return -1;
  return e.itemRank ?? 1_000_000;
}

/**
 * Tasks planned for today or an earlier day (scheduled_on) join my today list without picking them:
 * open ones, or done today. Only mine or unassigned, in items I can edit, and not already picked.
 */
export function withPlannedTasks(
  selections: SelectionLite[],
  tasks: TaskRow[],
  items: ItemLite[],
  userId: string,
  today: string,
): SelectionLite[] {
  const picked = new Set(selections.map((s) => s.task_id));
  const canPick = new Set(items.filter((i) => i.canPick && !i.archived_at).map((i) => i.id));
  const planned = tasks
    .filter(
      (t) =>
        t.scheduled_on !== null &&
        t.scheduled_on <= today &&
        !picked.has(t.id) &&
        canPick.has(t.item_id) &&
        (t.assignee_id === null || t.assignee_id === userId),
    )
    .map((t) => ({ task_id: t.id, selected_on: t.scheduled_on as string }));
  return [...selections, ...planned];
}

/**
 * The tasks on my "today" list, exactly as the Today screen builds it (17א): the calendar shows
 * them in today's column too, so "בלי שעה" means the same in both places.
 */
export function todayListTasks(
  selections: SelectionLite[],
  tasks: TaskRow[],
  items: ItemLite[],
  userId: string,
  today: string,
  timeZone: string,
): TaskRow[] {
  const onList = withPlannedTasks(selections, tasks, items, userId, today);
  const { open, done } = buildTodayList(onList, tasks, items, {}, today, timeZone);
  return [...open, ...done].map((e) => e.task);
}

/** Open tasks I can still add: item not archived and editable by me, task not already on my list. */
export function buildPickerTasks(
  tasks: TaskRow[],
  items: ItemLite[],
  alreadySelected: Set<string>,
): PickerTask[] {
  const itemById = new Map(items.map((i) => [i.id, i]));
  return tasks
    .filter((t) => t.status === "open" && !alreadySelected.has(t.id))
    .flatMap((t) => {
      const item = itemById.get(t.item_id);
      if (!item || item.archived_at || !item.canPick) return [];
      return [
        {
          id: t.id,
          title: t.title,
          itemId: item.id,
          itemName: item.name,
          assigneeId: t.assignee_id,
          dueOn: t.due_on,
          urgency: t.urgency,
          durationMin: t.duration_min,
        },
      ];
    })
    .sort((a, b) => a.itemName.localeCompare(b.itemName, "he"));
}

/** Default picker view: tasks assigned to me or to nobody. */
export function isMineOrUnassigned(task: PickerTask, userId: string): boolean {
  return task.assigneeId === null || task.assigneeId === userId;
}

/** Picker tasks whose due date has passed, mine or unassigned, oldest due date first. */
export function buildOverdueTasks(picker: PickerTask[], userId: string, today: string) {
  return picker
    .filter((t) => isOverdue(t.dueOn, today) && isMineOrUnassigned(t, userId))
    .sort((a, b) => (a.dueOn ?? "").localeCompare(b.dueOn ?? ""));
}

/**
 * One practical tip for the "today" screen, by priority: overdue tasks, too many active items,
 * no weekly focus, a goal with no open task, a stuck item. Hidden kinds are skipped.
 */
export function pickTip(state: TipState & { hasFocus: boolean }): Tip | null {
  const hidden = new Set(state.hidden);
  const candidates: (Tip | null)[] = [
    state.overdueCount > 0 ? { kind: "overdue", count: state.overdueCount } : null,
    state.activeCount > state.activeLimit
      ? { kind: "too-many-active", count: state.activeCount, limit: state.activeLimit }
      : null,
    state.hasItems && !state.hasFocus ? { kind: "no-focus" } : null,
    state.goalNoTask ? { kind: "goal-no-task", item: state.goalNoTask } : null,
    state.stuck ? { kind: "stuck", item: state.stuck } : null,
  ];
  return candidates.find((t): t is Tip => t !== null && !hidden.has(t.kind)) ?? null;
}
