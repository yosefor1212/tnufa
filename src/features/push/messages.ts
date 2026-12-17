import { addDays, type LocalDate } from "@/lib/dates";
import { he } from "@/lib/i18n/he";

export type PushMessage = { title: string; body: string; url: string; tag: string };
export type DailyTask = {
  id: string;
  title: string;
  status: "open" | "done" | "cancelled";
  assignee_id: string | null;
  due_on: string | null;
};

/** How many task names fit in one notification line. */
const SHOWN = 3;

/** Morning: what's on my "today" list, plus open tasks due today that are mine or unassigned. */
export function morningTasks(
  tasks: DailyTask[],
  selected: Set<string>,
  userId: string,
  today: LocalDate,
): DailyTask[] {
  const mine = (t: DailyTask) => t.assignee_id === null || t.assignee_id === userId;
  const open = tasks.filter((t) => t.status === "open");
  return [
    ...open.filter((t) => selected.has(t.id)),
    ...open.filter((t) => !selected.has(t.id) && t.due_on === today && mine(t)),
  ];
}

/** Tasks whose due date was yesterday (so each one is announced once), mine or unassigned. */
export function newlyOverdue(tasks: DailyTask[], userId: string, today: LocalDate): DailyTask[] {
  const yesterday = addDays(today, -1);
  return tasks.filter(
    (t) =>
      t.status === "open" &&
      t.due_on === yesterday &&
      (t.assignee_id === null || t.assignee_id === userId),
  );
}

export function morningMessage(tasks: DailyTask[]): PushMessage | null {
  if (!tasks.length) return null;
  const p = he.push;
  return {
    title: p.morningTitle,
    body: p.morningBody(
      tasks.slice(0, SHOWN).map((t) => t.title),
      tasks.length - SHOWN,
    ),
    url: "/today",
    tag: "morning",
  };
}

export function overdueMessage(tasks: DailyTask[]): PushMessage | null {
  if (!tasks.length) return null;
  const p = he.push;
  return {
    title: p.overdueTitle(tasks.length),
    body: p.overdueBody(
      tasks.slice(0, SHOWN).map((t) => t.title),
      tasks.length - SHOWN,
    ),
    url: "/today",
    tag: "overdue",
  };
}
