import { isLocalDate } from "@/lib/dates";

/**
 * The AI assistant (stage 3) only ever PROPOSES. A proposal is data the person approves one by
 * one; nothing is created, changed or deleted before that. Here: reading the model's answer.
 * The answer is untrusted text, so everything is validated and trimmed, and anything unknown is dropped.
 */
export const MAX_PROPOSALS = 20;

export type TaskProposal = {
  kind: "task";
  title: string;
  /** The exact name of one of the person's items, or null (the person picks). */
  item: string | null;
  urgency: "urgent" | "medium" | "general" | null;
  /** The day to do it, YYYY-MM-DD. */
  day: string | null;
};
export type IdeaProposal = { kind: "idea"; name: string };
/**
 * A change to a task that already exists. The task is named by id (checked again, under the person's
 * own permissions, when they approve); the title is only what the person sees. Deleting is never
 * done without a separate, explicit confirmation.
 */
export type TaskChangeProposal =
  | { kind: "complete"; taskId: string; taskTitle: string }
  | { kind: "delete"; taskId: string; taskTitle: string }
  | { kind: "rename"; taskId: string; taskTitle: string; newTitle: string };
export type Proposal = TaskProposal | IdeaProposal | TaskChangeProposal;

/** An existing open task the model may refer to, by its position (1-based) in the list it was given. */
export type KnownTask = { id: string; title: string };
export const MAX_KNOWN_TASKS = 60;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const URGENCIES = ["urgent", "medium", "general"] as const;

const text = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max) : "";

/** One entry of the model's list → a proposal, or null when it is not a valid one. */
export function toProposal(entry: unknown): Proposal | null {
  if (!entry || typeof entry !== "object") return null;
  const e = entry as Record<string, unknown>;
  if (e.kind === "idea") {
    const name = text(e.name, 120);
    return name ? { kind: "idea", name } : null;
  }
  if (e.kind === "complete" || e.kind === "delete" || e.kind === "rename") {
    if (typeof e.taskId !== "string" || !UUID.test(e.taskId)) return null;
    const taskTitle = text(e.taskTitle, 200);
    if (e.kind === "rename") {
      const newTitle = text(e.newTitle, 200);
      return newTitle ? { kind: "rename", taskId: e.taskId, taskTitle, newTitle } : null;
    }
    return { kind: e.kind, taskId: e.taskId, taskTitle };
  }
  if (e.kind === "task") {
    const title = text(e.title, 200);
    if (!title) return null;
    const day = typeof e.day === "string" && isLocalDate(e.day) ? e.day : null;
    return {
      kind: "task",
      title,
      item: text(e.item, 120) || null,
      urgency: URGENCIES.find((u) => u === e.urgency) ?? null,
      day,
    };
  }
  return null;
}

/** The model's raw answer (maybe wrapped in prose or a code fence) → at most MAX_PROPOSALS proposals. */
export function parseProposals(raw: string, known: KnownTask[] = []): Proposal[] {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return [];
  try {
    const data: unknown = JSON.parse(raw.slice(start, end + 1));
    const list = (data as { proposals?: unknown }).proposals;
    if (!Array.isArray(list)) return [];
    return list
      .map((entry) => toProposal(resolveRef(entry, known)))
      .filter((p): p is Proposal => p !== null)
      .slice(0, MAX_PROPOSALS);
  } catch {
    return [];
  }
}

/**
 * The model refers to an existing task by its number in the list it was given ("ref"). Here that
 * becomes the real id and title. A number outside the list (or a hallucinated one) is dropped.
 */
function resolveRef(entry: unknown, known: KnownTask[]): unknown {
  if (!entry || typeof entry !== "object") return entry;
  const e = entry as Record<string, unknown>;
  if (e.kind !== "complete" && e.kind !== "delete" && e.kind !== "rename") return entry;
  const ref = typeof e.ref === "number" ? Math.trunc(e.ref) : 0;
  const task = known[ref - 1];
  if (!task) return null;
  return { kind: e.kind, taskId: task.id, taskTitle: task.title, newTitle: e.newTitle };
}
