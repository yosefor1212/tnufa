import type { TaskWaitingReason } from "@/types/database";

/** The five user-facing states (stage 2 part 1). Open tasks split by work_state. */
export type TaskState = "todo" | "doing" | "waiting" | "done" | "cancelled";

type StateFields = {
  status: string;
  work_state?: string | null;
};

export function taskStateOf(task: StateFields): TaskState {
  if (task.status === "done") return "done";
  if (task.status === "cancelled") return "cancelled";
  if (task.work_state === "doing") return "doing";
  if (task.work_state === "waiting") return "waiting";
  return "todo";
}

export const WAITING_REASONS: TaskWaitingReason[] = ["answer", "partner", "blocked"];

export function parseWaitingReason(value: unknown): TaskWaitingReason | null {
  return WAITING_REASONS.includes(value as TaskWaitingReason) ? (value as TaskWaitingReason) : null;
}

export type DependencyLink = { task_id: string; depends_on_id: string };

/**
 * The open tasks a task still waits for: its dependencies that are neither done nor cancelled.
 * Empty = "אפשר עכשיו".
 */
export function openBlockers<T extends { id: string; status: string }>(
  taskId: string,
  links: DependencyLink[],
  tasks: T[],
): T[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  return links
    .filter((l) => l.task_id === taskId)
    .flatMap((l) => {
      const t = byId.get(l.depends_on_id);
      return t && t.status === "open" ? [t] : [];
    });
}
